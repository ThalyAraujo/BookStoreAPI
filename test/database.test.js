const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const mysql = require('mysql2');
const createDatabase = require('../src/config/database');

test('Apenas colunas DATE são lidas como texto, sem conversão de fuso horário', t => {
    t.mock.method(mysql, 'createConnection', options => options);
    assert.deepEqual(createDatabase({}).dateStrings, ['DATE']);
});

test('Sem chave pública, a configuração aceita DB_PASS e dispensa a leitura de arquivo', t => {
    const read = t.mock.method(fs, 'readFileSync', () => assert.fail('Leitura inesperada'));
    const connect = t.mock.method(mysql, 'createConnection', options => options);
    const options = createDatabase({ DB_PASS: 'legacy', DB_SERVER_PUBLIC_KEY: '' });
    assert.equal(connect.mock.callCount(), 1);
    assert.equal(read.mock.callCount(), 0);
    assert.equal(options.serverPublicKey, undefined);
    assert.equal(options.password, 'legacy');
});

test('A configuração usa a chave indicada e dá prioridade a DB_PASSWORD', t => {
    const read = t.mock.method(fs, 'readFileSync', () => 'fixture');
    t.mock.method(mysql, 'createConnection', options => options);
    const options = createDatabase({ DB_PASSWORD: 'current', DB_PASS: 'legacy', DB_SERVER_PUBLIC_KEY: 'test.pem' });
    assert.deepEqual(read.mock.calls[0].arguments, ['test.pem', 'utf8']);
    assert.equal(options.serverPublicKey, 'fixture');
    assert.equal(options.password, 'current');
});
