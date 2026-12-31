const { version } = require('../../package.json');
const bookSchemas = require('./schemas/book');
const responseSchemas = require('./schemas/error');
const paths = require('./paths/books');

const repository = 'https://github.com/ThalyAraujo/BookStoreAPI';

module.exports = {
    openapi: '3.0.3',
    info: {
        title: 'BookStoreAPI',
        version,
        description:
            'Browse a book catalog, search by title, genre, author or release date, and manage individual records. Responses use JSON. Status and error messages are in Portuguese. Write operations change the connected database.',
        license: { name: 'MIT', url: repository + '/blob/main/LICENSE' }
    },
    externalDocs: { description: 'Source code on GitHub', url: repository },
    servers: [{ url: '/', description: 'Current origin' }],
    tags: [{ name: 'Books', description: 'Catalog queries and book management.' }],
    paths,
    components: { schemas: { ...bookSchemas, ...responseSchemas } }
};
