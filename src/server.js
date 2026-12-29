const { once } = require('node:events');
const { createServer } = require('node:http');
const createDatabase = require('./config/database');
const createApp = require('./app');

async function startServer(db, options) {
    const server = createServer(createApp(db));
    try {
        await new Promise((resolve, reject) => {
            db.connect(err => (err ? reject(err) : resolve()));
        });
        server.listen(options);
        await once(server, 'listening');
    } catch (error) {
        db.destroy();
        throw error;
    }

    db.once('error', () => {
        console.error('A conexão com o MySQL foi interrompida.');
        process.exitCode = 1;
        server.close();
    });
    server.once('close', () => db.end());
    return server;
}

async function main() {
    require('dotenv').config();
    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT deve ser um número inteiro entre 1 e 65535.');
    }

    const db = createDatabase(process.env);
    const server = await startServer(db, { port });
    console.log(`Servidor rodando na porta ${port}`);
    process.once('SIGINT', () => server.close());
    process.once('SIGTERM', () => server.close());
}

if (require.main === module) {
    main().catch(error => {
        console.error('Falha ao iniciar a API.', error.code || 'Verifique a configuração do servidor e do MySQL.');
        process.exitCode = 1;
    });
}

module.exports = startServer;
