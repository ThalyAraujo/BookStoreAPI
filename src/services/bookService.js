class BookNotFoundError extends Error {
    constructor() {
        super('Livro não encontrado.');
    }
}

function createBookService(repository) {
    async function getById(id) {
        const book = await repository.findById(id);
        if (!book) throw new BookNotFoundError();
        return book;
    }

    async function create(book) {
        const id = await repository.insert(book);
        return { id, ...book };
    }

    async function update(id, book) {
        const found = await repository.update(id, book);
        if (!found) throw new BookNotFoundError();
    }

    async function remove(id) {
        const found = await repository.remove(id);
        if (!found) throw new BookNotFoundError();
    }

    return { list: filters => repository.findAll(filters), getById, create, update, remove };
}

module.exports = { createBookService, BookNotFoundError };
