const BookId = {
    type: 'integer',
    format: 'int64',
    minimum: 1,
    maximum: 4294967295,
    description: 'Positive decimal identifier without leading zeros.',
    example: 1
};

function textField(description, maxLength, example) {
    return { type: 'string', description, minLength: 1, maxLength, pattern: '\\S', example };
}

const fields = {
    book: textField('Book title.', 255, 'A ponte das marés'),
    genre: textField('Literary genre.', 100, 'Romance'),
    writer: textField('Author name.', 255, 'Lia Fontes'),
    releaseDate: {
        type: 'string',
        format: 'date',
        pattern: '^[1-9]\\d{3}-\\d{2}-\\d{2}$',
        description: 'Valid calendar date from 1000 through 9999 in YYYY-MM-DD format, without a time or time zone.',
        example: '2001-03-14'
    }
};

const BookInput = {
    type: 'object',
    description:
        'All four fields are required. Text is trimmed before validation. Blank values and extra fields are rejected.',
    required: Object.keys(fields),
    additionalProperties: false,
    properties: fields,
    example: Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.example]))
};

const Book = {
    type: 'object',
    required: ['id', ...BookInput.required],
    properties: { id: { $ref: '#/components/schemas/BookId' }, ...fields },
    example: { id: 1, ...BookInput.example }
};

module.exports = { Book, BookInput, BookId };
