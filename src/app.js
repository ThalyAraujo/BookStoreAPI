const express = require('express');
const cors = require('cors');
const createBookRepository = require('./repositories/bookRepository');
const { createBookService } = require('./services/bookService');
const createBookController = require('./controllers/bookController');
const createBookRoutes = require('./routes/bookRoutes');
const { routeNotFound, errorHandler } = require('./middlewares/errorHandler');
const registerDocs = require('./docs/swaggerConfig');

function createApp(db, env = process.env) {
    const app = express();
    const repository = createBookRepository(db);
    const service = createBookService(repository);
    const controller = createBookController(service);

    app.use(cors());
    app.use(express.json());
    app.use(createBookRoutes(controller));
    registerDocs(app, env);
    app.use(routeNotFound);
    app.use(errorHandler);
    return app;
}

module.exports = createApp;
