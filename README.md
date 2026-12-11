# Construção Rápido

App de modulação de alvenaria estrutural (bloco estrutural): primeira fiada,
amarrações em L e T, pilares, grout, canaletas, relatório PDF e construção 3D.

- **Site em produção:** https://construcao.orionplay3.top
- **Autor:** Augusto (`guto1892`)

## Versões neste repositório

| Pasta | O quê |
|---|---|
| `artefato/` | Código-fonte do app Construção Rápido como artefato Muse (TypeScript/React + Bun + Drizzle). É a versão que deu certo e está em uso. |
| `original/` | O protótipo HTML enviado pelo Augusto em 2026-12-08, ponto de partida do app. |
| `php/` | Porte PHP do app — a versão que está no ar (v1.0.0, com "Editar parede"). |

## Versão PHP — como rodar

Requisitos: **PHP 8.2** com a extensão **pdo_sqlite** habilitada.

1. Envie o conteúdo da pasta `php/` para a pasta do subdomínio/domínio na hospedagem.
2. Confira no seletor de PHP do cPanel que a versão é 8.x com `pdo_sqlite`.
3. Acesse o endereço do app. O banco SQLite é criado sozinho em `data/app.db`.
4. Crie a primeira conta em "Criar conta" — ela vira administradora.

O site em produção roda esta versão PHP em https://construcao.orionplay3.top.
O detalhe completo está em `php/README.md`.

## Versão artefato (`artefato/`)

É o código-fonte do espaço TypeScript do Muse (slug `construcao-rapido`):
cliente React em `client/src/`, ações do servidor em `server/src/`,
migrações Drizzle em `drizzle/`. O motor de modulação está em
`client/src/lib/modulation.ts` e o catálogo de blocos em
`client/src/lib/catalog.ts`.

O artefato roda dentro do ambiente Muse (Bun + runtime de espaços);
não é um projeto pronto para rodar sozinho fora dele sem adaptação.

## Protótipo original (`original/`)

Arquivo único `construcao-rapido-prototipo.html` — HTML/CSS/JS puro, abre
direto no navegador. Foi o protótipo enviado pelo Augusto em 2026-12-08
e a base a partir da qual o app foi construído.
