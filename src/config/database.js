const fs = require('node:fs');
const mysql = require('mysql2');

function createDatabase(env) {
    return mysql.createConnection({
        host: env.DB_HOST,
        port: env.DB_PORT,
        dateStrings: ['DATE'],
        user: env.DB_USER,
        password: env.DB_PASSWORD ?? env.DB_PASS,
        serverPublicKey: env.DB_SERVER_PUBLIC_KEY ? fs.readFileSync(env.DB_SERVER_PUBLIC_KEY, 'utf8') : undefined,
        database: env.DB_NAME
    });
}

module.exports = createDatabase;
