const { BookNotFoundError } = require('../services/bookService');
const { BookValidationError } = require('../validators/bookValidator');

function routeNotFound(req, res) {
    res.status(404).json({ error: 'Rota não encontrada.' });
}

function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    if (err instanceof BookValidationError) return res.status(400).json({ error: err.message });
    if (err instanceof BookNotFoundError) return res.status(404).json({ error: err.message });
    if (err.status === 400) return res.status(400).json({ error: 'Requisição inválida.' });
    if (err.status === 413) return res.status(413).json({ error: 'Corpo da requisição muito grande.' });
    if (err.status === 415) return res.status(415).json({ error: 'Formato de conteúdo não suportado.' });
    res.status(500).json({ error: 'Erro interno ao processar a solicitação.' });
}

module.exports = { routeNotFound, errorHandler };
