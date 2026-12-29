const test = require('node:test');
const assert = require('node:assert/strict');
const createBookRepository = require('../src/repositories/bookRepository');

function setup(t, result, error = null) {
    const query = t.mock.fn((sql, params, callback) => queueMicrotask(() => callback(error, result)));
    return { repository: createBookRepository({ query }), query };
}

test('A pesquisa separa valores com apóstrofos do SQL e combina apenas os filtros presentes', async t => {
    const { repository, query } = setup(t, []);
    const filters = { releaseDate: '2000-01-01', writer: "D'Ávila" };
    await repository.findAll(filters);
    const [sql, params] = query.mock.calls[0].arguments;
    assert.equal(sql, 'SELECT * FROM booksinfo WHERE writer LIKE ? AND releaseDate = ?');
    assert.deepEqual(params, ["%D'Ávila%", filters.releaseDate]);
});

test('Consultas consecutivas não compartilham filtros ou parâmetros', async t => {
    const { repository, query } = setup(t, []);
    await repository.findAll({ genre: 'Romance' });
    await repository.findAll();
    assert.deepEqual(query.mock.calls[1].arguments.slice(0, 2), ['SELECT * FROM booksinfo', []]);
});

test('Uma consulta por ID sem linhas devolve undefined', async t => {
    const { repository } = setup(t, []);
    assert.equal(await repository.findById(42), undefined);
});

test('O cadastro devolve apenas o identificador gerado pelo MySQL', async t => {
    const { repository } = setup(t, { insertId: 65, affectedRows: 1 });
    assert.equal(
        await repository.insert({ book: 'Sol', writer: 'Ana', genre: 'Poesia', releaseDate: '2000-03-20' }),
        65
    );
});

test('A atualização de um livro existente com dados iguais continua válida', async t => {
    const { repository } = setup(t, { affectedRows: 1, changedRows: 0 });
    assert.equal(
        await repository.update(42, { book: 'Sol', writer: 'Ana', genre: 'Poesia', releaseDate: '2000-03-20' }),
        true
    );
});

test('A exclusão sem linhas afetadas devolve false', async t => {
    const { repository } = setup(t, { affectedRows: 0 });
    assert.equal(await repository.remove(42), false);
});

test('O repositório propaga o erro original da consulta', async t => {
    const failure = new Error('indisponível');
    const { repository } = setup(t, undefined, failure);
    await assert.rejects(repository.findAll(), error => error === failure);
});
