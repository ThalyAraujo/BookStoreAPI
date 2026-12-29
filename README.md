
# API de Livros

Esta é uma API simples para gerenciar informações sobre livros, construída com Node.js, Express e MySQL. A API permite realizar operações CRUD (Criar, Ler, Atualizar e Deletar) em uma base de dados de livros.

## Tecnologias Utilizadas

- Node.js
- Express
- MySQL
- Joi (para validação de dados)
- dotenv (para gerenciamento de variáveis de ambiente)
- cors (para permitir requisições de diferentes origens)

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
| `npm test` | Executa os testes HTTP das seis rotas com o executor nativo do Node.js. |

Após `npm ci`, execute `npm test` sem iniciar a API ou o MySQL. Os testes HTTP utilizam portas locais temporárias e simulam as respostas do banco. A suíte também verifica a inicialização e o encerramento do servidor. Ela não lê o arquivo `.env` nem altera os livros de desenvolvimento.

Para medir a cobertura dos arquivos da aplicação, execute `node --test --experimental-test-coverage --test-coverage-include="src/**/*.js"`.

A API começa a receber requisições após a conexão com o MySQL. Ao encerrar com Ctrl+C, o servidor aguarda as requisições em andamento antes de fechar a conexão com o banco.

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
