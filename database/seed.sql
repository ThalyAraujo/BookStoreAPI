SET NAMES utf8mb4;

INSERT INTO booksinfo (book, genre, writer, releaseDate)
SELECT books.book, books.genre, books.writer, books.releaseDate
FROM (
    SELECT 'A ponte das marés' AS book, 'Romance' AS genre, 'Lia Fontes' AS writer, '2001-03-14' AS releaseDate
    UNION ALL SELECT 'O farol de vidro', 'Mistério', 'Bento Reis', '2012-09-01'
    UNION ALL SELECT 'As luas de Sálvia', 'Fantasia', 'Eva Prado', '2019-11-23'
    UNION ALL SELECT 'Órbita de cobre', 'Ficção científica', 'Caio Vale', '2020-02-29'
    UNION ALL SELECT 'O mapa do vento sul', 'Aventura', 'Dora Neves', '1998-04-18'
    UNION ALL SELECT 'Chuva nos telhados', 'Poesia', 'Ivo Campos', '2007-06-12'
    UNION ALL SELECT 'O verão dos sinos', 'Romance', 'Lia Fontes', '2014-01-25'
    UNION ALL SELECT 'A última chave azul', 'Mistério', 'Bento Reis', '2017-07-03'
    UNION ALL SELECT 'Os jardins de névoa', 'Fantasia', 'Eva Prado', '2022-08-15'
    UNION ALL SELECT 'Estação Horizonte', 'Ficção científica', 'Caio Vale', '2023-05-19'
    UNION ALL SELECT 'Trilhas do vale branco', 'Aventura', 'Dora Neves', '2005-10-21'
    UNION ALL SELECT 'Entre rios e letras', 'Poesia', 'Ivo Campos', '2012-09-01'
    UNION ALL SELECT 'Cartas para o inverno', 'Romance', 'Mara Lins', '2021-12-04'
    UNION ALL SELECT 'O retrato da estação', 'Mistério', 'Nilo Luz', '2016-02-11'
    UNION ALL SELECT 'O reino das raízes', 'Fantasia', 'Clara Monte', '2009-03-27'
    UNION ALL SELECT 'Frequência zero', 'Ficção científica', 'Rui Pires', '2024-06-08'
    UNION ALL SELECT 'Além da serra violeta', 'Aventura', 'Nina Lago', '2003-09-30'
    UNION ALL SELECT 'Pequenas constelações', 'Poesia', 'Tom Bastos', '2020-02-29'
    UNION ALL SELECT 'As janelas de abril', 'Romance', 'Mara Lins', '2018-04-09'
    UNION ALL SELECT 'Sombras no cais', 'Mistério', 'Nilo Luz', '2022-08-15'
    UNION ALL SELECT 'A coroa dos ventos', 'Fantasia', 'Clara Monte', '2013-11-06'
    UNION ALL SELECT 'Amanhã em Titã', 'Ficção científica', 'Rui Pires', '2025-01-17'
    UNION ALL SELECT 'A ilha das bússolas', 'Aventura', 'Nina Lago', '2015-07-28'
    UNION ALL SELECT 'Versos de argila', 'Poesia', 'Tom Bastos', '2010-05-13'
    UNION ALL SELECT 'O café da praça antiga', 'Romance', 'Lia Fontes', '2024-06-08'
    UNION ALL SELECT 'O enigma dos relógios', 'Mistério', 'Nilo Luz', '2008-10-02'
    UNION ALL SELECT 'A cidade das penas', 'Fantasia', 'Eva Prado', '2023-03-16'
    UNION ALL SELECT 'Memórias de silício', 'Ficção científica', 'Rui Pires', '2019-12-22'
    UNION ALL SELECT 'Expedição ao rio dourado', 'Aventura', 'Dora Neves', '2021-09-05'
    UNION ALL SELECT 'No silêncio das marés', 'Poesia', 'Ivo Campos', '2025-04-26'
) AS books
WHERE NOT EXISTS (
    SELECT 1 FROM booksinfo AS existing
    WHERE existing.book = books.book AND existing.writer = books.writer
);
