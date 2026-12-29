function createBookController(service) {
    async function list(req, res) {
        res.json(await service.list());
    }

    async function search(req, res) {
        res.json(await service.list(req.query));
    }

    async function getById(req, res) {
        res.json(await service.getById(req.params.id));
    }

    async function create(req, res) {
        const book = await service.create(req.body);
        res.status(201).json(book);
    }

    async function update(req, res) {
        await service.update(req.params.id, req.body);
        res.json({ message: 'Livro atualizado com sucesso.' });
    }

    async function remove(req, res) {
        await service.remove(req.params.id);
        res.json({ message: 'Livro excluído com sucesso.' });
    }

    return { list, search, getById, create, update, remove };
}

module.exports = createBookController;
