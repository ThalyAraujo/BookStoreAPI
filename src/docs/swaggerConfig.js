const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function docsEnabled(env) {
    const setting = env.SWAGGER_ENABLED?.trim().toLowerCase();
    return setting ? setting === 'true' : env.NODE_ENV !== 'production';
}

function registerDocs(app, env) {
    if (!docsEnabled(env)) return;

    const swaggerUi = require('swagger-ui-express');
    const specification = require('./openapi');
    const options = {
        customSiteTitle: 'BookStoreAPI | API Reference',
        customCss: readFileSync(join(__dirname, 'swagger.css'), 'utf8'),
        swaggerOptions: {
            url: '/openapi.json',
            layout: 'BaseLayout',
            validatorUrl: null,
            deepLinking: true,
            displayRequestDuration: true,
            filter: true,
            defaultModelExpandDepth: 2,
            tagsSorter: 'alpha',
            operationsSorter: (a, b) => {
                const order = ['get', 'post', 'put', 'delete'];
                return order.indexOf(a.get('method')) - order.indexOf(b.get('method'));
            },
            supportedSubmitMethods: ['get', 'post', 'put', 'delete']
        }
    };

    const footer = `<footer class="docs-footer">
        <strong>BookStoreAPI</strong>
        <span>Developed by Nátaly Araújo</span>
        <a href="${specification.externalDocs.url}">GitHub</a>
    </footer>`;

    // Keep the footer outside Swagger's render tree and support both /docs and /docs/.
    const html = swaggerUi
        .generateHTML(null, options)
        .replace('<head>', '<head><meta name="viewport" content="width=device-width, initial-scale=1">')
        .replace('</body>', footer + '</body>')
        .replaceAll('="./', '="/docs/');
    app.get('/openapi.json', (req, res) => res.json(specification));
    app.get('/docs', (req, res) => res.type('html').send(html));
    app.use('/docs', swaggerUi.serveFiles(null, options));
}

module.exports = registerDocs;
