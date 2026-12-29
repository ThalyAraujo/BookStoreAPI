const { Router } = require('express');
const { validateBook, validateId, validateFilters } = require('../validators/bookValidator');

function handleAsync(handler) {
    return (req, res, next) => handler(req, res).catch(next);
}

function createBookRoutes(controller) {
    const router = Router();
    router.param('id', validateId);
    router.get('/books', handleAsync(controller.list));
    router.get('/books/search', validateFilters, handleAsync(controller.search));
    router.get('/books/:id', handleAsync(controller.getById));
    router.post('/books', validateBook, handleAsync(controller.create));
    router.put('/books/:id', validateBook, handleAsync(controller.update));
    router.delete('/books/:id', handleAsync(controller.remove));
    return router;
}

module.exports = createBookRoutes;
