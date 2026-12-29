const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const createApp = require('../src/app');

const book = { book: 'Maré', genre: 'Romance', writer: 'Lia', releaseDate: '2024-02-29' };
const saved = { id: 7, ...book };
const values = [book.book, book.genre, book.writer, book.releaseDate];

async function request(method, path, result, body, contentType = 'application/json') {
    const queries = [];
    const db = {
        query(sql, ...args) {
            const callback = args.pop();
            queries.push({ sql, params: args[0] ?? [] });
            if (result instanceof Error) return queueMicrotask(() => callback(result));
            queueMicrotask(() => callback(null, result));
        }
    };
    const server = createApp(db).listen(0, '127.0.0.1');
    try {
        await once(server, 'listening');
        const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
            method,
            headers: { 'Content-Type': contentType },
            signal: AbortSignal.timeout(5000),
            body: typeof body === 'string' ? body : JSON.stringify(body)
        });
        assert.match(response.headers.get('content-type'), /^application\/json\b/);
        return { status: response.status, data: await response.json(), queries };
    } finally {
        await server[Symbol.asyncDispose]();
    }
}

function expectError(response, status) {
    assert.equal(response.status, status);
    assert.deepEqual(Object.keys(response.data), ['error']);
    assert.equal(typeof response.data.error, 'string');
    assert.ok(response.data.error.trim());
    if (status === 404) assert.equal(response.data.error, 'Livro não encontrado.');
    assert.equal(response.queries.length, status === 404 || status === 500 ? 1 : 0);
}

function expectQuery(response, sql, params = []) {
    assert.equal(response.queries.length, 1);
    const [query] = response.queries;
    assert.equal(query.sql.replace(/\s+/g, ' ').trim(), sql);
    assert.deepEqual(query.params, params);
}

test('GET lista os livros', async () => {
    const response = await request('GET', '/books', [saved]);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, [saved]);
    expectQuery(response, 'SELECT * FROM booksinfo');
});

test('GET retorna uma coleção vazia quando não há livros', async () => {
    const response = await request('GET', '/books', []);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, []);
    expectQuery(response, 'SELECT * FROM booksinfo');
});

test('GET encontra o livro por ID', async () => {
    const response = await request('GET', '/books/7', [saved]);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, saved);
    expectQuery(response, 'SELECT * FROM booksinfo WHERE id = ?', [7]);
});

test('A data de um livro consultado pode ser reenviada no PUT sem conversão', async () => {
    const response = await request('GET', '/books/7', [saved]);
    assert.equal(response.status, 200);
    const { id, ...body } = response.data;
    assert.equal(body.releaseDate, '2024-02-29');
    const update = await request('PUT', '/books/' + id, { affectedRows: 1 }, body);
    assert.equal(update.status, 200);
    assert.deepEqual(update.queries[0].params, [...values, id]);
});

test('GET retorna 404 para ID inexistente', async () => {
    expectError(await request('GET', '/books/7', []), 404);
});

test('GET combina quatro filtros com parâmetros na ordem correta', async () => {
    const response = await request('GET', '/books/search?' + new URLSearchParams(book), [saved]);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, [saved]);
    expectQuery(
        response,
        'SELECT * FROM booksinfo WHERE book LIKE ? AND genre LIKE ? AND writer LIKE ? AND releaseDate = ?',
        ['%Maré%', '%Romance%', '%Lia%', book.releaseDate]
    );
});

test('GET retorna lista vazia para pesquisa sem correspondência', async () => {
    const response = await request('GET', '/books/search?genre=Drama', []);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, []);
    expectQuery(response, 'SELECT * FROM booksinfo WHERE genre LIKE ?', ['%Drama%']);
});

test('POST retorna o ID gerado pelo banco', async () => {
    const response = await request('POST', '/books', { insertId: 7 }, book);
    assert.equal(response.status, 201);
    assert.deepEqual(response.data, saved);
    expectQuery(response, 'INSERT INTO booksinfo (book, genre, writer, releaseDate) VALUES (?, ?, ?, ?)', values);
});

test('PUT atualiza todos os campos do livro', async () => {
    const response = await request('PUT', '/books/7', { affectedRows: 1 }, book);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, { message: 'Livro atualizado com sucesso.' });
    expectQuery(response, 'UPDATE booksinfo SET book = ?, genre = ?, writer = ?, releaseDate = ? WHERE id = ?', [
        ...values,
        7
    ]);
});

test('DELETE confirma a exclusão', async () => {
    const response = await request('DELETE', '/books/7', { affectedRows: 1 });
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, { message: 'Livro excluído com sucesso.' });
    expectQuery(response, 'DELETE FROM booksinfo WHERE id = ?', [7]);
});

for (const method of ['PUT', 'DELETE']) {
    test(method + ' retorna 404 para livro inexistente', async () => {
        expectError(await request(method, '/books/7', { affectedRows: 0 }, method === 'PUT' ? book : undefined), 404);
    });
}

for (const method of ['GET', 'PUT', 'DELETE']) {
    const ids = method === 'GET' ? ['0', '-1', 'abc', '1.2', '1e2', '4294967296', '01'] : ['-1'];
    for (const id of ids) {
        test(method + ' rejeita ID ' + id, async () => {
            expectError(
                await request(
                    method,
                    '/books/' + id,
                    method === 'GET' ? [saved] : { affectedRows: 1 },
                    method === 'PUT' ? book : undefined
                ),
                400
            );
        });
    }
}

for (const method of ['POST', 'PUT']) {
    const path = method === 'POST' ? '/books' : '/books/7';
    for (const [label, body] of Object.entries({
        'campo ausente': { ...book, writer: undefined },
        'título vazio': { ...book, book: '' },
        'autor em branco': { ...book, writer: '  ' },
        'gênero em branco': { ...book, genre: '  ' },
        'data vazia': { ...book, releaseDate: '' },
        'ano não bissexto': { ...book, releaseDate: '2023-02-29' },
        'dia inexistente': { ...book, releaseDate: '2024-04-31' },
        'formato de data inválido': { ...book, releaseDate: '29/02/2024' },
        'campo desconhecido': { ...book, id: 99 },
        'gênero muito longo': { ...book, genre: 'a'.repeat(101) }
    })) {
        test(method + ' rejeita ' + label, async () => {
            expectError(await request(method, path, { insertId: 7, affectedRows: 1 }, body), 400);
        });
    }
}

for (const filter of ['releaseDate=2024-02-31', 'genre=A&genre=B']) {
    test('GET rejeita filtro inválido ' + filter, async () => {
        expectError(await request('GET', '/books/search?' + filter, []), 400);
    });
}

for (const [method, path] of [
    ['GET', '/books'],
    ['GET', '/books/search?writer=Lia'],
    ['GET', '/books/7'],
    ['POST', '/books'],
    ['PUT', '/books/7'],
    ['DELETE', '/books/7']
]) {
    test(method + ' ' + path + ' trata falha do banco sem revelar detalhes', async () => {
        const response = await request(
            method,
            path,
            new Error('internal-db-detail'),
            ['POST', 'PUT'].includes(method) ? book : undefined
        );
        expectError(response, 500);
        assert.doesNotMatch(JSON.stringify(response.data), /internal-db-detail/);
    });
}

test('GET sem filtros pesquisa toda a coleção', async () => {
    const response = await request('GET', '/books/search', [saved]);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, [saved]);
    expectQuery(response, 'SELECT * FROM booksinfo');
});

test('GET aceita o maior ID permitido pelo schema', async () => {
    const id = 4294967295;
    const row = { ...book, id };
    const response = await request('GET', '/books/' + id, [row]);
    assert.equal(response.status, 200);
    assert.deepEqual(response.data, row);
    expectQuery(response, 'SELECT * FROM booksinfo WHERE id = ?', [id]);
});

test('POST remove espaços antes de gravar e responder', async () => {
    const response = await request('POST', '/books', { insertId: 42 }, { ...book, book: '  Maré  ' });
    assert.equal(response.status, 201);
    assert.deepEqual(response.data, { ...book, id: 42 });
    assert.deepEqual(response.queries[0].params, values);
});

test('Rota inexistente retorna erro JSON sem acessar o banco', async () => {
    const response = await request('GET', '/unknown');
    assert.equal(response.status, 404);
    assert.deepEqual(response.data, { error: 'Rota não encontrada.' });
    assert.equal(response.queries.length, 0);
});

test('JSON incompleto é rejeitado antes da validação do livro', async () => {
    const response = await request('POST', '/books', null, '{"book":');
    expectError(response, 400);
    assert.equal(response.data.error, 'Requisição inválida.');
});

test('Corpo acima do limite retorna 413', async () => {
    expectError(await request('POST', '/books', null, { ...book, book: 'a'.repeat(110000) }), 413);
});

test('Codificação JSON não suportada retorna 415', async () => {
    expectError(await request('POST', '/books', null, book, 'application/json; charset=iso-8859-1'), 415);
});
