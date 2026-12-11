# Construção Rápido — versão PHP (v1.0.0)

Porte PHP standalone do artefato Construção Rápido (alvenaria estrutural em
bloco de concreto, famílias 29/39). Sem scanner — o scanner foi removido do
app a pedido do Augusto em 2026-12-10 e não existe nesta versão.

## Requisitos
- PHP 8.x com `pdo_sqlite`, `sqlite3` e `mbstring`
- Pasta `data/` gravável pelo PHP
- HTTPS recomendado; o 3D usa Three.js via CDN (precisa de internet no navegador)

## Instalação
1. Envie o conteúdo deste pacote para a pasta do subdomínio/domínio na hospedagem.
2. Confira no seletor de PHP do cPanel que a versão é 8.x com `pdo_sqlite`.
3. Acesse o endereço do app. O banco SQLite é criado sozinho em `data/app.db`.
4. Crie a primeira conta em "Criar conta" — ela vira administradora. Não há
   senha padrão no código: nenhuma credencial em texto claro nos arquivos.

## Estrutura
- `index.php` — roteador (login/cadastro, projetos, visão geral, modulação,
  catálogo, relatório PDF, construção 3D)
- `api.php` — API JSON com login + CSRF (projetos, paredes, modulação, layout 3D)
- `config.php` — configuração, famílias 29/39, classes e linhas do catálogo
- `lib/db.php` — SQLite (PDO), projetos isolados por usuário, paredes
- `lib/auth.php` — sessão e login (senha só como hash bcrypt; 1º usuário = admin)
- `lib/modulacao.php` — motor de modulação (porte fiel do artefato),
  validação de paredes, pilares e contatos L/T do 3D
- `lib/elevacao.php` — elevação em SVG e primeira fiada em 3D (SVG isométrico)
- `inc/layout.php` — cabeçalho, navegação e rodapé
- `assets/style.css`, `assets/app.js` (formulário de parede, pilares, vãos),
  `assets/view3d.js` (Three.js: construção bloco a bloco, mover paredes, uniões)
- `tests/test.php` — testes do motor (CLI); `tests/http_test.sh` — suíte HTTP
- `data/` — banco (`app.db`, criado no primeiro acesso; protegido por `.htaccess`)

## Regras de modulação (confirmadas pelo Augusto)
- B34 sempre é o início e o fim de cada parede (extremidades livres).
- Canto em L: o B34 alterna a cada fiada — horizontal (34 cm) nas ímpares,
  vertical (só a testa, marcada com X) nas pares.
- Encontro em T: o B34 é sempre vertical (só a testa) nas fiadas ímpares e o
  B54 fica horizontal e centrado sobre ele nas pares; no meio da parede o B54
  é uma peça única atravessando o ponto, centralizada sobre o B34.
- Canaleta corrida na 5ª e na 11ª fiada e na cinta do topo — nessas fiadas não
  entra B34/B54.
- Graute nos cantos, encontros, sempre nas duas extremidades de cada porta e
  janela, e a cada 1,20 m (sem ponto dentro de vão).
- Parede de divisa não aceita porta nem janela.
- Pilar (bloco pilar 19x19/19x29/19x39): só manual ou por espaçamento, nunca
  automático em cantos/encontros; é uma coluna separada que interrompe a
  parede, sem compensador encostado; pilar no início é sempre o primeiro
  elemento (posição 0) e no fim sempre o último; altura manual em metros ou
  fiadas, podendo passar da altura da parede.
- Compensador sinalizado quando o comprimento está fora do módulo.

## Funcionalidades
- **Projetos:** família 29/39, linha 19/14/9, altura da parede e desperdício
  (%), salvos por usuário (um usuário não vê os projetos do outro).
- **Visão geral:** parâmetros do projeto, resumo de materiais e cadastro de
  paredes (nome, comprimento em METROS, altura, encontros L/T, encontros em T
  no meio por posição em cm, divisa, portas/janelas com posição e dimensões,
  pilares manuais e por espaçamento com botão "Gerar pontos do espaçamento na
  lista"). Cada parede da lista tem botão **Editar**, que abre o mesmo
  formulário já preenchido com os dados dela (encontros, vãos e pilares
  preservados); o botão **Editar parede** também existe no cartão de cada
  parede na Modulação. Salvar atualiza a parede com as mesmas validações do
  cadastro, e modulação, quantidades, elevação, PDF e 3D passam a refletir a
  parede editada.
- **Modulação:** elevação ilustrada por parede, quantidades por peça
  (B39/B29, B19/B14, B34 L, B34 de extremidade, B34/B54 ou B29/B44 do T por
  fiada, canaletas, compensadores, blocos pilar), graute, argamassa e aço.
- **Catálogo de blocos:** classes A/B (fbk 4,0–18 MPa) e C (fbk ≥ 3,0 MPa),
  linhas 19/14/9, bloco pilar, bloco J, pré-moldados e regras de amarração.
- **Relatório PDF:** Imprimir / Salvar como PDF — uma página por parede
  (elevação, quantidades e "Primeira fiada em 3D — início e fim da parede":
  fiada inteira em perspectiva + 3 primeiros blocos do início e 3 do fim) e
  página final com o resumo de materiais.
- **Construção 3D:** Three.js via CDN, construção montada bloco a bloco com
  as cores da elevação, portas/janelas, graute e pilares na altura de cada um;
  giro/zoom/pan, vistas geral/cima/frente, giro automático e modo
  "Mover paredes" (arrastar pelo chão, girar −15°/+15°/90°, posição e ângulo
  salvos; ponta com ponta forma União em L, ponta no meio forma União em T,
  registrada nos encontros e valendo para a modulação).

## Testes
- `php tests/test.php` — 41 checagens do motor (caso de referência, B34,
  alternância do L, T vertical/centrado, canaleta, pilares, divisa, validações,
  uniões L/T). **Atenção:** o caso de referência 4 m × 2,80 m família 39 dá
  **88 B39, 0 B19, 30 canaletas, 22 B34 de extremidade, 140 peças no total,
  110 blocos sem perda e 116 com 5%** — conferido rodando o `modulation.ts`
  do próprio artefato com bun no mesmo caso (o PHP reproduz o artefato peça
  por peça). Os números 124/12/11/136/143 informados na tarefa não batem com
  o motor do artefato; o porte segue o artefato, que é a referência de
  comportamento.
- `bash tests/http_test.sh` — 19 checagens HTTP (registro/login, projeto,
  parede, modulação via API, páginas, relatório, 3D, união L via layout,
  isolamento por usuário) + casos de **edição de parede** (editar comprimento,
  encontro e altura de pilar; preservação de vãos e pilares; edição de parede
  inexistente e de outro usuário recusadas com 404; botão "Editar parede" na
  Modulação e suporte a `?edit_wall=` no JS).

## Limitações
- O cálculo é estimativo, a partir da modulação; confirmar com o responsável
  técnico antes de comprar.
- O gesto de arrastar a parede com o dedo/mouse no 3D foi implementado, mas
  não foi exercitado num navegador real (só o motor/API de uniões foi testado);
  a renderização 3D também não foi vista num navegador real.
- O 3D depende do CDN do Three.js.
