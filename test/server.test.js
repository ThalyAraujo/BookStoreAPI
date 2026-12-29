const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const startServer = require('../src/server');

const options = { port: 0, host: '127.0.0.1' };

function fakeConnection(t, error) {
    const db = new EventEmitter();
    db.connect = callback => queueMicrotask(() => callback(error));
    db.end = t.mock.fn();
    db.destroy = t.mock.fn();
    return db;
}

test('O fechamento do servidor encerra a conexão uma única vez', async t => {
    const db = fakeConnection(t);
    const server = await startServer(db, options);
    try {
        assert.ok(server.listening);
        assert.equal(db.end.mock.callCount(), 0);
    } finally {
        await server[Symbol.asyncDispose]();
    }
    assert.equal(server.listening, false);
    assert.equal(db.end.mock.callCount(), 1);
});

test('Falha na conexão inicial libera o cliente e impede a inicialização', async t => {
    const db = fakeConnection(t, new Error('indisponível'));
    await assert.rejects(startServer(db, options), /indisponível/);
    assert.equal(db.destroy.mock.callCount(), 1);
});

test('Perda da conexão interrompe o servidor sem registrar detalhes privados', async t => {
    const previousExitCode = process.exitCode;
    const log = t.mock.method(console, 'error', () => {});
    const db = fakeConnection(t);
    const server = await startServer(db, options);
    try {
        const closed = once(server, 'close');
        db.emit('error', new Error('internal-db-detail'));
        assert.equal(server.listening, false);
        await closed;
        assert.equal(process.exitCode, 1);
        assert.equal(db.end.mock.callCount(), 1);
        assert.deepEqual(log.mock.calls[0].arguments, ['A conexão com o MySQL foi interrompida.']);
    } finally {
        process.exitCode = previousExitCode;
        if (server.listening) await server[Symbol.asyncDispose]();
    }
});

test('Porta ocupada libera a conexão aberta com o banco', async t => {
    const server = await startServer(fakeConnection(t), options);
    const db = fakeConnection(t);
    try {
        await assert.rejects(startServer(db, { ...options, port: server.address().port }), { code: 'EADDRINUSE' });
        assert.equal(db.destroy.mock.callCount(), 1);
    } finally {
        await server[Symbol.asyncDispose]();
    }
});
