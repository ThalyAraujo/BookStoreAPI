const test = require('node:test');
const assert = require('node:assert/strict');
const { createBookService, BookNotFoundError } = require('../src/services/bookService');

const book = { book: 'O farol', genre: 'Mistério', writer: 'Lia', releaseDate: '2020-01-01' };

test('A criação combina o ID do repositório com o livro sem alterar a entrada', async t => {
    const insert = t.mock.fn(async () => 81);
    const service = createBookService({ insert });
    const result = await service.create(Object.freeze({ ...book }));
    assert.deepEqual(result, { id: 81, ...book });
    assert.deepEqual(
        insert.mock.calls.map(call => call.arguments),
        [[book]]
    );
});

test('A pesquisa repassa os filtros e mantém uma coleção vazia', async t => {
    const findAll = t.mock.fn(async () => []);
    const service = createBookService({ findAll });
    const filters = { writer: 'Lia', genre: 'Mistério' };
    assert.deepEqual(await service.list(filters), []);
    assert.deepEqual(findAll.mock.calls[0].arguments, [filters]);
});

for (const [method, operation, args, missing] of [
    ['getById', 'findById', [12], undefined],
    ['update', 'update', [12, book], false],
    ['remove', 'remove', [12], false]
]) {
    test(method + ' identifica um livro inexistente com uma única operação', async t => {
        const perform = t.mock.fn(async () => missing);
        const service = createBookService({ [operation]: perform });
        await assert.rejects(service[method](...args), BookNotFoundError);
        assert.deepEqual(
            perform.mock.calls.map(call => call.arguments),
            [args]
        );
    });
}

test('Uma falha do repositório não é confundida com um livro inexistente', async () => {
    const failure = new Error('indisponível');
    const service = createBookService({
        findById: async () => {
            throw failure;
        }
    });
    await assert.rejects(service.getById(10), error => error === failure);
});
