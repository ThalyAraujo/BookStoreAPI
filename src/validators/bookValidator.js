const Joi = require('joi');

class BookValidationError extends Error {}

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
        return next(new BookValidationError(message));
    }
    req.body = value;
    next();
}

function validateId(req, res, next, id) {
    if (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) {
        return next(new BookValidationError('Informe um ID de livro válido.'));
    }
    req.params.id = Number(id);
    next();
}

function validateFilters(req, res, next) {
    const { error, value } = filterSchema.validate(req.query);
    if (error) return next(new BookValidationError('Filtros de pesquisa inválidos.'));
    req.query = value;
    next();
}

module.exports = { validateBook, validateId, validateFilters, BookValidationError };
