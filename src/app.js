const express = require('express');
const Joi = require('joi');
const cors = require('cors');

const fields = {
    book: Joi.string().trim().min(1).max(255),
    genre: Joi.string().trim().min(1).max(100),
    writer: Joi.string().trim().min(1).max(255),
    releaseDate: Joi.string().custom((value, helpers) => {
        if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return helpers.error('any.invalid');
        const date = new Date(value);
        if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
            return helpers.error('any.invalid');
        }
        return value;
    })
};
const filterSchema = Joi.object(fields);
const bookSchema = filterSchema.fork(Object.keys(fields), field => field.required()).required();

function validateBook(req, res, next) {
    const { error, value } = bookSchema.validate(req.body);
    if (error) {
        const field = error.details[0].path[0];
        const message =
            field === 'releaseDate'
                ? 'Informe uma data de lançamento válida no formato AAAA-MM-DD.'
                : 'Informe título, gênero, autor e data de lançamento válidos.';
        return res.status(400).json({ error: message });
    }
    req.body = value;
    next();
}

function notFound(res) {
    return res.status(404).json({ error: 'Livro não encontrado.' });
}

function respondToChange(res, next, message) {
    return (err, result) => {
        if (err) return next(err);
        if (result.affectedRows === 0) return notFound(res);
        res.json({ message });
    };
}

function createApp(db) {
    const app = express();
    app.use(cors());
    app.use(express.json());

    app.param('id', (req, res, next, id) => {
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) {
            return res.status(400).json({ error: 'Informe um ID de livro válido.' });
        }
        req.params.id = Number(id);
        next();
    });

    app.get('/books', (req, res, next) => {
        db.query('SELECT * FROM booksinfo', (err, rows) => {
            if (err) return next(err);
            res.json(rows);
        });
    });

    app.get('/books/search', (req, res, next) => {
        const { error, value } = filterSchema.validate(req.query);
        if (error) return res.status(400).json({ error: 'Filtros de pesquisa inválidos.' });

        const conditions = [];
        const params = [];
        for (const field of ['book', 'genre', 'writer']) {
            if (value[field]) {
                conditions.push(field + ' LIKE ?');
                params.push('%' + value[field] + '%');
            }
        }
        if (value.releaseDate) {
            conditions.push('releaseDate = ?');
            params.push(value.releaseDate);
        }

        const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : '';
        db.query('SELECT * FROM booksinfo' + where, params, (err, rows) => {
            if (err) return next(err);
            res.json(rows);
        });
    });

    app.get('/books/:id', (req, res, next) => {
        db.query('SELECT * FROM booksinfo WHERE id = ?', [req.params.id], (err, rows) => {
            if (err) return next(err);
            if (rows.length === 0) return notFound(res);
            res.json(rows[0]);
        });
    });

    app.post('/books', validateBook, (req, res, next) => {
        const { book, genre, writer, releaseDate } = req.body;
        db.query(
            'INSERT INTO booksinfo (book, genre, writer, releaseDate) VALUES (?, ?, ?, ?)',
            [book, genre, writer, releaseDate],
            (err, result) => {
                if (err) return next(err);
                res.status(201).json({ id: result.insertId, ...req.body });
            }
        );
    });

    app.put('/books/:id', validateBook, (req, res, next) => {
        const { book, genre, writer, releaseDate } = req.body;
        db.query(
            'UPDATE booksinfo SET book = ?, genre = ?, writer = ?, releaseDate = ? WHERE id = ?',
            [book, genre, writer, releaseDate, req.params.id],
            respondToChange(res, next, 'Livro atualizado com sucesso.')
        );
    });

    app.delete('/books/:id', (req, res, next) => {
        db.query(
            'DELETE FROM booksinfo WHERE id = ?',
            [req.params.id],
            respondToChange(res, next, 'Livro excluído com sucesso.')
        );
    });

    app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        if (err.status === 400) return res.status(400).json({ error: 'Requisição inválida.' });
        if (err.status === 413) return res.status(413).json({ error: 'Corpo da requisição muito grande.' });
        if (err.status === 415) return res.status(415).json({ error: 'Formato de conteúdo não suportado.' });
        res.status(500).json({ error: 'Erro interno ao processar a solicitação.' });
    });

    return app;
}

module.exports = createApp;
