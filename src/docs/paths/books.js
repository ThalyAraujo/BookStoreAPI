const { Book, BookInput } = require('../schemas/book');

function schema(name) {
    return { $ref: '#/components/schemas/' + name };
}

function response(description, model, example) {
    return { description, content: { 'application/json': { schema: model, example } } };
}

function error(description, message) {
    return response(description, schema('ErrorResponse'), { error: message });
}

const id = {
    name: 'id',
    in: 'path',
    required: true,
    schema: schema('BookId'),
    example: 1,
    description: 'Book ID from 1 to 4294967295. Use decimal digits without leading zeros.'
};
const filters = Object.entries(BookInput.properties).map(([name, field]) => ({
    name,
    in: 'query',
    required: false,
    schema: field,
    description:
        name === 'releaseDate'
            ? 'Exact release date (YYYY-MM-DD).'
            : field.description + ' Partial match after trimming.',
    example: field.example
}));

const requestBody = {
    required: true,
    description: 'Complete book details without the ID. The JSON body is limited to 100 KiB.',
    content: { 'application/json': { schema: schema('BookInput'), example: BookInput.example } }
};
const collection = response('Matching books, or an empty array.', { type: 'array', items: schema('Book') }, [
    Book.example
]);
const failure = error('Internal error.', 'Erro interno ao processar a solicitação.');
const invalidId = error('Invalid book ID.', 'Informe um ID de livro válido.');
const missing = error('No book has this ID.', 'Livro não encontrado.');
const bodyErrors = {
    413: error('JSON body exceeds the size limit.', 'Corpo da requisição muito grande.'),
    415: error('Unsupported character set or content encoding.', 'Formato de conteúdo não suportado.')
};

function invalidInput(includeId) {
    const examples = {
        fields: { value: { error: 'Informe título, gênero, autor e data de lançamento válidos.' } },
        date: { value: { error: 'Informe uma data de lançamento válida no formato AAAA-MM-DD.' } },
        json: { value: { error: 'Requisição inválida.' } }
    };
    if (includeId) examples.id = { value: invalidId.content['application/json'].example };
    return {
        description: includeId ? 'Invalid ID, book details or JSON.' : 'Invalid book details or JSON.',
        content: { 'application/json': { schema: schema('ErrorResponse'), examples } }
    };
}

module.exports = {
    '/books': {
        get: {
            tags: ['Books'],
            operationId: 'listBooks',
            summary: 'List all books',
            description: 'Return the entire catalog. An empty catalog returns an empty array.',
            responses: { 200: collection, 500: failure }
        },
        post: {
            tags: ['Books'],
            operationId: 'createBook',
            summary: 'Add a book',
            description: 'Create one catalog entry and return the submitted fields with the generated ID.',
            requestBody,
            responses: {
                201: response('Book created.', schema('Book'), { ...Book.example, id: 31 }),
                400: invalidInput(false),
                ...bodyErrors,
                500: failure
            }
        }
    },
    '/books/search': {
        get: {
            tags: ['Books'],
            operationId: 'searchBooks',
            summary: 'Search the catalog',
            description:
                'All supplied filters must match. Text filters use partial matches and the date must match exactly. Omit all filters to list every book. Unknown, repeated or blank parameters are rejected.',
            parameters: filters,
            responses: {
                200: collection,
                400: error('Invalid search filters.', 'Filtros de pesquisa inválidos.'),
                500: failure
            }
        }
    },
    '/books/{id}': {
        get: {
            tags: ['Books'],
            operationId: 'getBookById',
            summary: 'Get a book by ID',
            description: 'Return a single catalog entry identified by its numeric ID.',
            parameters: [id],
            responses: {
                200: response('Book found.', schema('Book'), Book.example),
                400: invalidId,
                404: missing,
                500: failure
            }
        },
        put: {
            tags: ['Books'],
            operationId: 'updateBook',
            summary: 'Update a book',
            description: 'Replace all four editable fields of an existing book. The ID stays the same.',
            parameters: [id],
            requestBody,
            responses: {
                200: response('Book updated.', schema('SuccessMessage'), { message: 'Livro atualizado com sucesso.' }),
                400: invalidInput(true),
                404: missing,
                ...bodyErrors,
                500: failure
            }
        },
        delete: {
            tags: ['Books'],
            operationId: 'deleteBook',
            summary: 'Delete a book',
            description: 'Remove the specified book from the catalog and return a confirmation message.',
            parameters: [id],
            responses: {
                200: response('Book deleted.', schema('SuccessMessage'), { message: 'Livro excluído com sucesso.' }),
                400: invalidId,
                404: missing,
                500: failure
            }
        }
    }
};
