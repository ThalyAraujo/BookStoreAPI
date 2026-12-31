const ErrorResponse = {
    type: 'object',
    required: ['error'],
    additionalProperties: false,
    properties: { error: { type: 'string', example: 'Livro não encontrado.' } }
};

const SuccessMessage = {
    type: 'object',
    required: ['message'],
    additionalProperties: false,
    properties: { message: { type: 'string', example: 'Livro atualizado com sucesso.' } }
};

module.exports = { ErrorResponse, SuccessMessage };
