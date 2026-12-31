const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const SwaggerParser = require('@apidevtools/swagger-parser');
const createApp = require('../src/app');
const spec = require('../src/docs/openapi');
const { version } = require('../package.json');
const { validateBook, validateFilters, validateId } = require('../src/validators/bookValidator');

async function start(t, env = {}) {
    const db = {
        query(sql, params, callback) {
            callback(null, []);
        }
    };
    const server = createApp(db, env).listen(0, '127.0.0.1');
    t.after(() => server[Symbol.asyncDispose]());
    await once(server, 'listening');
    return path => fetch('http://127.0.0.1:' + server.address().port + path);
}

test('Swagger UI carrega os recursos locais e utiliza a especificação da própria API', async t => {
    const get = await start(t, { NODE_ENV: 'development' });
    const response = await get('/docs');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    const html = await response.text();
    assert.match(html, /<title>BookStoreAPI \| API Reference<\/title>/);
    assert.match(html, /name="viewport"/);
    assert.match(html, /id="swagger-ui"/);
    for (const path of ['/docs/swagger-ui.css', '/docs/swagger-ui-bundle.js', '/docs/swagger-ui-init.js']) {
        assert.ok(html.includes(path));
        const asset = await get(path);
        assert.equal(asset.status, 200);
        const content = await asset.text();
        if (path.endsWith('init.js')) {
            assert.match(content, /"url":\s*"\/openapi.json"/);
            assert.match(content, /"validatorUrl":\s*null/);
            for (const option of ['deepLinking', 'displayRequestDuration', 'filter']) {
                assert.ok(content.includes('"' + option + '": true'));
            }
        }
    }
});

test('O JSON publicado é OpenAPI 3.0.3 válido, com referências locais resolvíveis', async t => {
    const get = await start(t);
    const response = await get('/openapi.json');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /application\/json/);
    const document = await response.json();
    assert.deepEqual(document, spec);
    assert.equal(document.openapi, '3.0.3');
    assert.equal(document.info.title, 'BookStoreAPI');
    assert.equal(document.info.version, version);
    assert.equal(document.info.license.name, 'MIT');
    assert.equal(document.servers[0].url, '/');
    const parsed = await SwaggerParser.validate(document, { resolve: { external: false } });
    const schemas = parsed.components.schemas;
    assert.equal(schemas.Book.properties.id, schemas.BookId);
    assert.equal(parsed.paths['/books'].post.requestBody.content['application/json'].schema, schemas.BookInput);
    assert.equal(
        parsed.paths['/books/{id}'].delete.responses[200].content['application/json'].schema,
        schemas.SuccessMessage
    );
    assert.equal(parsed.paths['/books'].get.responses[500].content['application/json'].schema, schemas.ErrorResponse);
});

test('As seis operações possuem identificadores únicos e respostas documentadas', () => {
    const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
        Object.entries(item).map(([method, operation]) => [method.toUpperCase() + ' ' + path, operation])
    );
    assert.deepEqual(operations.map(([key]) => key).sort(), [
        'DELETE /books/{id}',
        'GET /books',
        'GET /books/search',
        'GET /books/{id}',
        'POST /books',
        'PUT /books/{id}'
    ]);
    const ids = new Set();
    for (const [key, op] of operations) {
        assert.ok(op.summary && op.description && op.operationId, key);
        ids.add(op.operationId);
        assert.ok(op.responses[key.startsWith('POST') ? 201 : 200]);
        assert.ok(op.responses[500]);
        if (key.includes('{id}')) {
            assert.ok(op.parameters.some(p => p.name === 'id' && p.in === 'path' && p.required));
            assert.ok(op.responses[404]);
        }
    }
    assert.equal(ids.size, 6);
});

test('Os exemplos de corpo, filtros e ID passam pelos validadores das rotas', t => {
    const next = t.mock.fn(error => assert.ifError(error));
    for (const operation of [spec.paths['/books'].post, spec.paths['/books/{id}'].put]) {
        const body = structuredClone(operation.requestBody.content['application/json'].example);
        validateBook({ body }, {}, next);
    }
    const params = spec.paths['/books/search'].get.parameters;
    const query = Object.fromEntries(params.map(p => [p.name, p.example]));
    assert.deepEqual(Object.keys(query).sort(), ['book', 'genre', 'releaseDate', 'writer']);
    validateFilters({ query }, {}, next);
    validateId({ params: {} }, {}, next, String(spec.paths['/books/{id}'].get.parameters[0].example));
    assert.equal(next.mock.callCount(), 4);
});

for (const [label, env, enabled] of [
    ['produção por padrão', { NODE_ENV: 'production' }, false],
    ['produção habilitada explicitamente', { NODE_ENV: 'production', SWAGGER_ENABLED: 'true' }, true],
    ['desenvolvimento desabilitado', { NODE_ENV: 'development', SWAGGER_ENABLED: 'false' }, false],
    ['produção com valor vazio', { NODE_ENV: 'production', SWAGGER_ENABLED: '' }, false],
    ['valor desconhecido', { SWAGGER_ENABLED: 'invalid' }, false]
]) {
    test('Disponibilidade da documentação e GET /books em ' + label, async t => {
        const get = await start(t, env);
        for (const path of ['/docs', '/docs/', '/docs/swagger-ui-init.js', '/openapi.json']) {
            const response = await get(path);
            assert.equal(response.status, enabled ? 200 : 404, path);
            if (!enabled) assert.deepEqual(await response.json(), { error: 'Rota não encontrada.' });
            else await response.text();
        }
        const books = await get('/books');
        assert.equal(books.status, 200);
        assert.deepEqual(await books.json(), []);
    });
}
