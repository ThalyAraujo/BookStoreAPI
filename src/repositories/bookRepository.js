function createBookRepository(db) {
    function query(sql, params) {
        return new Promise((resolve, reject) => {
            db.query(sql, params, (error, result) => (error ? reject(error) : resolve(result)));
        });
    }

    function findAll(filters = {}) {
        const conditions = [];
        const params = [];
        for (const field of ['book', 'genre', 'writer']) {
            if (filters[field]) {
                conditions.push(field + ' LIKE ?');
                params.push('%' + filters[field] + '%');
            }
        }
        if (filters.releaseDate) {
            conditions.push('releaseDate = ?');
            params.push(filters.releaseDate);
        }
        const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : '';
        return query('SELECT * FROM booksinfo' + where, params);
    }

    async function findById(id) {
        const rows = await query('SELECT * FROM booksinfo WHERE id = ?', [id]);
        return rows[0];
    }

    async function insert({ book, genre, writer, releaseDate }) {
        const result = await query('INSERT INTO booksinfo (book, genre, writer, releaseDate) VALUES (?, ?, ?, ?)', [
            book,
            genre,
            writer,
            releaseDate
        ]);
        return result.insertId;
    }

    async function update(id, { book, genre, writer, releaseDate }) {
        const result = await query(
            'UPDATE booksinfo SET book = ?, genre = ?, writer = ?, releaseDate = ? WHERE id = ?',
            [book, genre, writer, releaseDate, id]
        );
        return result.affectedRows > 0;
    }

    async function remove(id) {
        const result = await query('DELETE FROM booksinfo WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    return { findAll, findById, insert, update, remove };
}

module.exports = createBookRepository;
