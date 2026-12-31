
# API de Livros

Esta é uma API simples para gerenciar informações sobre livros, construída com Node.js, Express e MySQL. A API permite realizar operações CRUD (Criar, Ler, Atualizar e Deletar) em uma base de dados de livros.

## Tecnologias Utilizadas

- Node.js
- Express
- MySQL
- Joi (para validação de dados)
- dotenv (para gerenciamento de variáveis de ambiente)
- cors (para permitir requisições de diferentes origens)
- Swagger UI e OpenAPI 3.0.3 (documentação interativa)

## Arquitetura em camadas

`src/server.js` carrega as configurações, abre a conexão com o MySQL e inicia o servidor HTTP. A função `createApp(db)` recebe a conexão e monta as camadas. Essa separação permite executar os testes com um banco simulado.

```text
src/
├── app.js
├── server.js
├── config/database.js
├── docs/
│   ├── openapi.js
│   ├── paths/books.js
│   ├── schemas/book.js
│   ├── schemas/error.js
│   ├── swaggerConfig.js
│   └── swagger.css
├── routes/bookRoutes.js
├── validators/bookValidator.js
├── controllers/bookController.js
├── services/bookService.js
├── repositories/bookRepository.js
└── middlewares/errorHandler.js
database/
├── schema.sql
└── seed.sql
test/
├── books.test.js
├── bookService.test.js
├── bookRepository.test.js
├── database.test.js
├── docs.test.js
└── server.test.js
```

| Componente | Responsabilidade |
| --- | --- |
| `server.js` | Iniciar o servidor e encerrar as conexões HTTP e MySQL. |
| `app.js` | Configurar Express, CORS e JSON, conectar as camadas e registrar os middlewares. |
| `docs` | Definir o contrato OpenAPI, os exemplos, a interface Swagger UI e sua disponibilidade. |
| `config` | Criar a conexão MySQL com as variáveis de ambiente. A opção `DB_SERVER_PUBLIC_KEY` aceita o caminho para a chave pública do servidor. |
| `routes` | Associar cada método e caminho aos validadores e ao controlador. |
| `validators` | Conferir IDs, filtros e campos do livro antes de consultar o banco. |
| `controllers` | Extrair dados da requisição, chamar o serviço e enviar a resposta HTTP. |
| `services` | Montar o livro criado e identificar operações sobre livros inexistentes. |
| `repositories` | Executar consultas parametrizadas e interpretar os resultados do MySQL. |
| `middlewares` | Tratar rotas desconhecidas e converter erros em respostas JSON. |

### Fluxo de uma requisição

```mermaid
flowchart TD
    Client[Cliente] --> App[Express]
    App --> Routes[Rotas]
    Routes -->|Com validação| Validator[Validador]
    Routes -->|Listagem| Controller[Controlador]
    Validator -->|Dados válidos| Controller
    Validator -->|Dados inválidos| Errors[Tratamento de erros]
    Controller --> Service[Serviço]
    Service --> Repository[Repositório]
    Repository -->|SQL parametrizado| DB[(MySQL)]
    DB -->|Resultado| Repository
    Repository -->|Dados| Service
    Service -->|Resultado| Controller
    Controller -->|Resposta JSON| Client
    Service -->|Livro ausente ou falha| Errors
    Errors -->|Erro em JSON| Client
```

Por exemplo, em `GET /books/7`, a rota valida o ID e o controlador encaminha o número ao serviço. O repositório consulta o MySQL com `WHERE id = ?`. Se encontrar o livro, o controlador responde com `200`. Se a consulta voltar vazia, o serviço sinaliza a ausência e o middleware responde com `404`.

## Ambiente de desenvolvimento

Utilize Node.js 24.x, npm e MySQL.

```bash
git clone https://github.com/ThalyAraujo/BookStoreAPI.git
cd BookStoreAPI
npm ci
```

O comando `npm ci` instala as versões registradas no `package-lock.json`.

1. Se ainda não existir um arquivo `.env`, copie `.env.example` para `.env`. Preencha as configurações locais e use `DB_PASSWORD` para a senha. Não compartilhe esse arquivo.
2. Crie um banco MySQL vazio para desenvolvimento e informe seu nome em `DB_NAME`.
3. No cliente MySQL, selecione esse banco e execute [schema.sql](database/schema.sql) para criar a tabela `booksinfo`.
4. Para trabalhar com dados fictícios, execute [seed.sql](database/seed.sql) no mesmo banco. O script inclui 30 livros e ignora combinações de título e autor já cadastradas.

## Execução e verificações

Execute `npm run dev` para reiniciar o servidor automaticamente ao editar o código ou `npm start` para iniciá-lo com Node.js. A API utiliza `http://localhost:3000` por padrão. Se a porta estiver ocupada, defina `PORT` no arquivo `.env`.

| Comando | Finalidade |
| --- | --- |
| `npm run lint` | Verifica o código com ESLint. |
| `npm run format:check` | Confere a formatação sem gravar alterações. |
| `npm run format` | Aplica a formatação com Prettier. |
| `npm test` | Executa os testes unitários, HTTP e de ciclo de vida do servidor com o Node.js. |

Após `npm ci`, execute `npm test` sem iniciar a API ou o MySQL. Os testes HTTP utilizam portas locais temporárias e simulam as respostas do banco. A suíte também verifica a inicialização e o encerramento do servidor. Ela não lê o arquivo `.env` nem altera os livros de desenvolvimento.

Para verificar apenas o serviço e o repositório ou medir a cobertura de todos os arquivos da aplicação, execute o comando correspondente na raiz do projeto.

```bash
node --test test/bookService.test.js test/bookRepository.test.js
node --test --experimental-test-coverage --test-coverage-include="src/**/*.js"
```

A API começa a receber requisições após a conexão com o MySQL. Ao encerrar com Ctrl+C, o servidor aguarda as requisições em andamento antes de fechar a conexão com o banco.

## Documentação interativa

Com o MySQL disponível, execute `npm run dev`. Na porta padrão, abra [Swagger UI](http://localhost:3000/docs) ou consulte a [especificação OpenAPI em JSON](http://localhost:3000/openapi.json). Se você definiu `PORT`, substitua `3000` pela porta exibida no terminal. O Swagger UI envia as requisições para a mesma origem da página.

### Consultar o catálogo

1. Em `/docs`, filtre por `/books/search` e expanda **GET /books/search**.
2. Selecione **Try it out** e preencha `book` com `ponte` e `writer` com `Lia`. Limpe os outros campos opcionais se quiser usar apenas esses dois filtros.
3. Selecione **Execute**. Confira o endereço da requisição, o status, a duração e o JSON retornado. Com os dados de exemplo, a busca encontra o livro *A ponte das marés*.

Para executar a consulta pelo terminal na porta padrão, use o comando abaixo.

```bash
curl "http://localhost:3000/books/search?book=ponte&writer=Lia"
```

**Atenção:** o Swagger UI envia requisições reais. As operações POST, PUT e DELETE modificam o banco conectado. Para explorar os dados sem alterá-los, use GET.

### Disponibilidade

Configure `SWAGGER_ENABLED` no ambiente e reinicie a aplicação. A opção controla a página, seus recursos estáticos e o JSON. As rotas de livros continuam disponíveis.

| Valor | Comportamento |
| --- | --- |
| Ausente ou vazio | Habilita a documentação por padrão, exceto quando `NODE_ENV=production`. |
| `true` | Habilita a documentação, inclusive em produção. |
| `false` | Desabilita a documentação. As URLs retornam `404`. |

Valores não reconhecidos desabilitam a documentação. O servidor usa arquivos locais para a interface. O comando `npm test` valida a especificação e suas referências sem enviá-las a um validador externo.

### Importar no Postman

1. Acesse `/openapi.json` e salve o JSON localmente.
2. No Postman, selecione **Import**, escolha o arquivo e importe a especificação como coleção.
3. Como a especificação usa o servidor relativo `/`, configure a URL base da coleção com a origem da sua API, por exemplo `http://localhost:3000`. Execute **GET /books** para verificar a conexão.

## Endpoints

Use IDs inteiros positivos de 1 a 4294967295, sem zeros à esquerda. O cadastro e a atualização exigem os quatro campos preenchidos e uma data válida no formato `AAAA-MM-DD`.

Erros seguem o formato `{"error":"Livro não encontrado."}`. A API responde com `400` para dados inválidos, `404` para um ID válido sem livro correspondente e `500` para falhas internas.

### 1. Obter todos os livros

- **GET** `/books/`

### 2. Buscar livros

- **GET** `/books/search?book=ponte&genre=Romance&writer=Lia&releaseDate=2001-03-14`

Os filtros são opcionais e podem ser combinados. A pesquisa compara trechos de texto e usa a data exata. Sem resultados, retorna `200` com `[]`.

### 3. Obter um livro por ID

- **GET** `/books/:id`

### 4. Adicionar um novo livro

- **POST** `/books/`

Em caso de sucesso, a API retorna `201` com os dados do livro e o `id` gerado pelo banco.

**Corpo da requisição:**

```json
{
    "book": "Título do Livro",
    "genre": "Gênero do Livro",
    "writer": "Autor do Livro",
    "releaseDate": "2024-02-29"
}
```

### 5. Deletar um livro

- **DELETE** `/books/:id`

### 6. Atualizar um livro

- **PUT** `/books/:id`

**Corpo da requisição:**

```json
{
  "book": "Título do Livro Atualizado",
  "genre": "Gênero do Livro Atualizado",
  "writer": "Autor do Livro Atualizado",
  "releaseDate": "2024-03-01"
}
```

## Contribuição

Contribuições são bem-vindas! Sinta-se à vontade para abrir uma issue ou enviar um pull request.

## Licença

Este projeto está licenciado sob a MIT License - veja o arquivo [LICENSE](LICENSE) para mais detalhes.
