<?php
// Construção Rápido — roteador (login, projetos, visão geral, modulação,
// catálogo, relatório PDF, construção 3D). Sem scanner.
declare(strict_types=1);
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/inc/layout.php';
$p = $_GET['p'] ?? 'home';
$u = current_user();

// ---------- Auth ----------
if ($p === 'logout') { logout(); header('Location: index.php?p=login'); exit; }
if ($p === 'login' || $p === 'register') {
    $erro = null; $modo = $p;
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!csrf_check($_POST['csrf'] ?? '')) $erro = 'Sessão expirada. Tente de novo.';
        elseif ($modo === 'register') {
            $r = register_user($_POST['username'] ?? '', $_POST['password'] ?? '');
            if ($r['ok']) { header('Location: index.php'); exit; } $erro = $r['erro'];
        } else {
            if (login_attempt($_POST['username'] ?? '', $_POST['password'] ?? '')) { header('Location: index.php'); exit; }
            $erro = 'Usuário ou senha incorretos.';
        }
    }
    layout_head($modo === 'register' ? 'Criar conta' : 'Entrar');
    echo '<div class="card narrow"><h1>🧱 Construção Rápido</h1><p class="muted">Alvenaria estrutural em bloco de concreto — famílias 29 e 39, modulação, pilares, 3D e relatório em PDF.</p>';
    if ($erro) echo '<div class="flash erro">' . h($erro) . '</div>';
    echo '<form method="post"><input type="hidden" name="csrf" value="' . h(csrf_token()) . '">';
    echo '<label>Usuário<input class="input" name="username" required minlength="3" maxlength="40" autocomplete="username"></label>';
    echo '<label>Senha<input class="input" type="password" name="password" required minlength="4" autocomplete="current-password"></label>';
    echo '<button class="btn primary">' . ($modo === 'register' ? 'Criar conta' : 'Entrar') . '</button></form>';
    echo '<p class="muted">' . ($modo === 'register' ? 'A primeira conta criada vira administradora. <a href="index.php?p=login">Já tenho conta</a>' : 'Ainda não tem conta? <a href="index.php?p=register">Criar conta</a> — a primeira conta vira administradora.') . '</p></div>';
    layout_foot(); exit;
}
require_login();
$u = current_user();

// ---------- Projetos ----------
if ($p === 'home') {
    $projects = list_projects_for_user((int)$u['id']);
    layout_head('Projetos'); flash(); flash_erro();
    echo '<h1>Meus projetos</h1><p class="muted">Cada projeto tem família (29/39), linha (19/14/9), altura da parede e desperdício próprios. As paredes ficam salvas por projeto.</p>';
    echo '<div class="card"><h2>Novo projeto</h2><form id="formProjeto" class="grid2">';
    echo '<input type="hidden" name="csrf" value="' . h(csrf_token()) . '">';
    echo '<label>Nome do projeto<input class="input" name="name" required placeholder="Ex.: Casa da mãe"></label>';
    echo '<label>Família do bloco<select class="input" name="family"><option value="39">Família 39 — módulo 40 cm (B39/B19/B34/B54)</option><option value="29">Família 29 — módulo 30 cm (B29/B14/B34/B44)</option></select></label>';
    echo '<label>Linha (espessura)<select class="input" name="line"><option value="14">Linha 14 — 14 cm</option><option value="19">Linha 19 — 19 cm</option><option value="9">Linha 9 — 9 cm</option></select></label>';
    echo '<label>Altura da parede (m)<input class="input" type="number" step="0.01" min="0.2" max="30" name="wall_height" value="2.80"></label>';
    echo '<label>Desperdício (%)<input class="input" type="number" step="0.5" min="0" max="50" name="waste" value="5"></label>';
    echo '<div><button class="btn primary">Criar projeto</button></div></form><div id="msgProjeto" class="muted"></div></div>';
    if ($projects) {
        echo '<div class="grid">';
        foreach ($projects as $pr) {
            $walls = list_walls((int)$pr['id']);
            echo '<div class="card"><h3>' . h($pr['name']) . '</h3><p class="muted">Família ' . h($pr['family']) . ' • Linha ' . h($pr['line']) . ' • Altura ' . fmt((float)$pr['wall_height']) . ' m • Desperdício ' . fmt((float)$pr['waste'], 1) . '% • ' . count($walls) . ' parede(s)</p>';
            echo '<a class="btn primary" href="index.php?p=painel&project_id=' . (int)$pr['id'] . '">Abrir</a> ';
            echo '<button class="btn" data-del-project="' . (int)$pr['id'] . '">Excluir</button></div>';
        }
        echo '</div>';
    } else echo '<p class="muted">Nenhum projeto ainda — crie o primeiro acima.</p>';
    layout_foot(); exit;
}

// ---------- Projeto selecionado ----------
$pid = (int)($_GET['project_id'] ?? 0);
$proj = get_project_for_user($pid, (int)$u['id']);
if (!$proj) { $_SESSION['flash_erro'] = 'Projeto não encontrado.'; header('Location: index.php'); exit; }
$spec = spec_of_project($proj);
$wallRows = list_walls($pid);
$inputs = []; $mods = [];
foreach ($wallRows as $row) { $in = wall_row_to_input($row); $inputs[] = $in; $mods[] = modulate_wall($in, $spec, (float)$proj['wall_height']); }
$totals = project_totals($mods, $inputs, (float)$proj['waste']);
$labels = piece_labels($spec);

// ---------- Visão geral ----------
if ($p === 'painel') {
    layout_head('Visão geral — ' . $proj['name']); flash(); flash_erro();
    echo '<h1>' . h($proj['name']) . '</h1><p class="muted">Família ' . h($proj['family']) . ' • Linha ' . h($proj['line']) . ' (' . (int)$spec['blockT'] . ' cm) • Bloco ' . (int)$spec['blockL'] . '×' . (int)$spec['blockH'] . ' cm • Junta ' . fmt((float)$spec['joint'], 0) . ' cm • Altura ' . fmt((float)$proj['wall_height']) . ' m • Desperdício ' . fmt((float)$proj['waste'], 1) . '%</p>';
    echo '<div class="card"><h2>Parâmetros do projeto</h2><form id="formProjeto" class="grid2"><input type="hidden" name="csrf" value="' . h(csrf_token()) . '"><input type="hidden" name="id" value="' . (int)$proj['id'] . '">';
    echo '<label>Nome<input class="input" name="name" value="' . h($proj['name']) . '" required></label>';
    echo '<label>Família<select class="input" name="family"><option value="39"' . ($proj['family'] === '39' ? ' selected' : '') . '>Família 39 — módulo 40 cm</option><option value="29"' . ($proj['family'] === '29' ? ' selected' : '') . '>Família 29 — módulo 30 cm</option></select></label>';
    echo '<label>Linha<select class="input" name="line"><option value="14"' . ($proj['line'] === '14' ? ' selected' : '') . '>Linha 14 — 14 cm</option><option value="19"' . ($proj['line'] === '19' ? ' selected' : '') . '>Linha 19 — 19 cm</option><option value="9"' . ($proj['line'] === '9' ? ' selected' : '') . '>Linha 9 — 9 cm</option></select></label>';
    echo '<label>Altura da parede (m)<input class="input" type="number" step="0.01" min="0.2" max="30" name="wall_height" value="' . h((string)$proj['wall_height']) . '"></label>';
    echo '<label>Desperdício (%)<input class="input" type="number" step="0.5" min="0" max="50" name="waste" value="' . h((string)$proj['waste']) . '"></label>';
    echo '<div><button class="btn primary">Salvar parâmetros</button></div></form><div id="msgProjeto" class="muted"></div></div>';
    // Resumo
    echo '<div class="grid3">';
    echo '<div class="card"><strong>' . $totals['paredes'] . '</strong> parede(s)<br><span class="muted">' . fmt($totals['comprimentoTotalM']) . ' m de parede • ' . fmt($totals['areaLiquidaM2']) . ' m²</span></div>';
    echo '<div class="card"><strong>' . $totals['blocosSemPerda'] . ' blocos</strong> (' . $totals['blocosComPerda'] . ' com ' . fmt((float)$proj['waste'], 0) . '% de perda)<br><span class="muted">' . $totals['counts']['inteiro'] . ' inteiros • ' . $totals['counts']['meio'] . ' meios • ' . $totals['counts']['canaleta'] . ' canaletas (' . $totals['canaletasComPerda'] . ' com perda) • ' . $totals['blocosPilar'] . ' blocos pilar</span></div>';
    echo '<div class="card"><strong>' . $totals['grautePontos'] . ' pontos de graute</strong><br><span class="muted">' . fmt($totals['grauteM3'], 3) . ' m³ de graute • ' . fmt($totals['acoKg'], 1) . ' kg de aço • ' . fmt($totals['argamassaM3'], 3) . ' m³ de argamassa</span></div>';
    echo '</div>';
    echo '<p><a class="btn primary" href="index.php?p=construcao3d&project_id=' . $pid . '">Ver construção em 3D</a> <a class="btn" href="index.php?p=relatorio&project_id=' . $pid . '">📄 Relatório PDF</a></p>';
    // Lista de paredes
    echo '<h2>Paredes</h2>';
    if ($inputs) {
        echo '<table class="tbl"><tr><th>Parede</th><th>Comprimento</th><th>Altura</th><th>Blocos</th><th>Graute</th><th></th></tr>';
        foreach ($inputs as $i => $w) {
            $m = $mods[$i];
            echo '<tr><td><strong>' . h($w['nome']) . '</strong>' . ($w['divisa'] ? ' <span class="tag">Divisa</span>' : '') . '<br><span class="muted">' . $m['fiadas'] . ' fiadas • ' . ($m['blocosPilar'] ? $m['blocosPilar'] . ' blocos pilar • ' : '') . count($w['vaos']) . ' vão(ões)</span></td>';
            echo '<td>' . fmt($w['comprimentoM']) . ' m</td><td>' . fmt($m['alturaRealM']) . ' m</td><td>' . $m['totalPecas'] . '</td><td>' . $m['grautePontos'] . ' pontos</td>';
            echo '<td><button class="btn small" data-edit-wall="' . (int)$wallRows[$i]['id'] . '">Editar</button> <button class="btn small" data-del-wall="' . (int)$wallRows[$i]['id'] . '" data-project="' . $pid . '">Excluir</button></td></tr>';
        }
        echo '</table>';
    } else echo '<p class="muted">Nenhuma parede ainda — cadastre a primeira abaixo.</p>';
    // Formulário de parede (JS monta vãos/encontros/pilares)
    echo '<div class="card"><h2 id="tituloParede">Nova parede</h2><div id="msgParede"></div>';
    echo '<form id="formParede" data-project="' . $pid . '"><input type="hidden" name="id" id="fId" value=""><input type="hidden" name="csrf" value="' . h(csrf_token()) . '">';
    echo '<div class="grid2"><label>Nome<input class="input" id="fNome" required placeholder="Ex.: Parede da sala"></label>';
    echo '<label>Comprimento (em METROS — ex.: 4 para 4 m, não 400)<input class="input" id="fComp" type="number" step="0.01" min="0.2" max="1000" required placeholder="4"></label>';
    echo '<label>Altura própria (m — vazio usa a do projeto)<input class="input" id="fAlt" type="number" step="0.01" min="0.2" max="30" placeholder="2,80"></label>';
    echo '<label>Desconto de vãos simples (m² — só quando não detalhar os vãos)<input class="input" id="fDesc" type="number" step="0.01" min="0" value="0"></label>';
    echo '<label>Encontro no início<select class="input" id="fInicio"><option value="livre">Livre</option><option value="L">Canto em L</option><option value="T">Encontro em T</option></select></label>';
    echo '<label>Encontro no fim<select class="input" id="fFim"><option value="livre">Livre</option><option value="L">Canto em L</option><option value="T">Encontro em T</option></select></label></div>';
    echo '<label><input type="checkbox" id="fDivisa"> Parede de divisa (sobre o limite do terreno — não aceita porta nem janela)</label>';
    echo '<h3>Portas e janelas</h3><p class="muted">Posição em cm a partir do início da parede. Graute sempre nas duas extremidades de cada vão.</p><div id="listaVaos"></div><button type="button" class="btn" id="addVao">+ Adicionar porta/janela</button>';
    echo '<h3>Encontros em T no meio da parede</h3><div id="listaMeio"></div><button type="button" class="btn" id="addMeio">+ Adicionar encontro</button>';
    echo '<h3>Bloco pilar</h3><div class="grid2"><label>Modelo<select class="input" id="fPilarModelo"><option value="19x39">19 × 19 × 39 cm</option><option value="19x29">19 × 19 × 29 cm</option><option value="19x19">19 × 19 × 19 cm</option></select></label>';
    echo '<label>Pilar a cada (m) — deixe vazio para não gerar<input class="input" id="fPilarEspac" type="number" step="0.1" min="0.5" max="100" placeholder="Ex.: 3"></label>';
    echo '<label>Altura dos pilares do espaçamento<select class="input" id="fPilarEspacModo"><option value="parede">Altura da parede</option><option value="metros">Em metros</option><option value="fiadas">Em fiadas</option></select></label>';
    echo '<label>Valor da altura do espaçamento<input class="input" id="fPilarEspacValor" type="number" step="0.01" placeholder="Ex.: 2,40"></label></div>';
    echo '<p class="muted">Pontos manuais de pilar: posição em cm (0 = o muro começa com o pilar; posição igual ao comprimento = pilar no fim). Altura própria em metros ou fiadas, podendo passar da altura da parede.</p><div id="listaPilares"></div><button type="button" class="btn" id="addPilar">+ Adicionar pilar</button> <button type="button" class="btn" id="gerarEspac">Gerar pontos do espaçamento na lista</button>';
    echo '<p><button class="btn primary">Salvar parede</button> <button type="button" class="btn" id="limparParede">Limpar</button></p></form></div>';
    echo '<script>window.WALLS_DATA=' . json_encode(array_map(fn($r)=>wall_row_to_input($r)+['id'=>(int)$r['id']], $wallRows), JSON_UNESCAPED_UNICODE) . ';window.PROJECT_ID=' . $pid . ';</script>';
    layout_foot(['assets/app.js']); exit;
}

// ---------- Modulação ----------
if ($p === 'modulacao') {
    layout_head('Modulação — ' . $proj['name']); flash();
    echo '<h1>Modulação — ' . h($proj['name']) . '</h1>';
    echo '<p class="muted">Família ' . h($proj['family']) . ' • módulo ' . fmt(module_cm($spec), 0) . ' cm • fiada ' . fmt(course_pitch_cm($spec), 0) . ' cm. B34 sempre no início e no fim de cada parede; no L ele alterna horizontal/vertical a cada fiada (a testa vertical aparece com X); no T o B34 é sempre vertical e o B54 fica centrado sobre ele; canaleta corrida na 5ª e na 11ª fiada e na cinta do topo, sem amarração nessas fiadas.</p>';
    if (!$inputs) { echo '<p class="muted">Nenhuma parede ainda. <a href="index.php?p=painel&project_id=' . $pid . '">Cadastre uma parede</a>.</p>'; layout_foot(); exit; }
    foreach ($inputs as $i => $w) {
        $m = $mods[$i];
        echo '<div class="card"><h2>' . h($w['nome']) . ' — ' . fmt($w['comprimentoM']) . ' m × ' . fmt($m['alturaRealM']) . ' m (' . $m['fiadas'] . ' fiadas)</h2>';
        echo '<p><a class="btn small" href="index.php?p=painel&project_id=' . $pid . '&edit_wall=' . (int)$wallRows[$i]['id'] . '">Editar parede</a></p>';
        echo elevacao_svg($w, $m, $spec);
        echo '<h3>Quantidades da parede</h3><table class="tbl">';
        foreach (count_rows($m, $spec) as $r) echo '<tr><td>' . h($r['label']) . '</td><td><strong>' . $r['count'] . '</strong></td></tr>';
        echo '<tr><td>Blocos pilar (' . h(pilar_label($m['pilarModelo'])) . ' cm)</td><td><strong>' . $m['blocosPilar'] . '</strong> (' . $m['blocosPilarManuais'] . ' manuais + ' . $m['blocosPilarEspac'] . ' do espaçamento)</td></tr>';
        echo '<tr><td>Total de peças (sem canaleta)</td><td><strong>' . $m['totalPecas'] . '</strong></td></tr>';
        echo '<tr><td>Graute</td><td><strong>' . $m['grautePontos'] . ' pontos</strong> — ' . fmt($m['grauteM3'], 3) . ' m³ — posições: ' . h(implode(', ', array_map(fn($x)=>round($x).' cm', $m['grauteXs']))) . '</td></tr>';
        echo '<tr><td>Argamassa / Aço</td><td>' . fmt($m['argamassaM3'], 3) . ' m³ • ' . fmt($m['acoKg'], 1) . ' kg</td></tr></table>';
        if ($m['pilarZonas']) { echo '<p class="muted">Pilares: ' . h(implode(', ', array_map(fn($z)=>'coluna ' . round($z['x0']) . '–' . round($z['x1']) . ' cm, ' . $z['fiadas'] . ' fiadas (' . fmt($z['alturaM']) . ' m)', $m['pilarZonas']))) . '</p>'; }
        if ($m['avisos']) { echo '<ul class="avisos">'; foreach ($m['avisos'] as $a) echo '<li>' . h($a) . '</li>'; echo '</ul>'; }
        echo '</div>';
    }
    echo '<div class="card"><h2>Resumo do projeto</h2><table class="tbl">';
    foreach (count_rows(['counts'=>$totals['counts'],'amarrTImpar'=>$totals['amarrTImpar'],'amarrTPar'=>$totals['amarrTPar'],'extremosB34'=>$totals['extremosB34']], $spec) as $r) echo '<tr><td>' . h($r['label']) . '</td><td><strong>' . $r['count'] . '</strong></td></tr>';
    echo '<tr><td>Blocos pilar por modelo</td><td>' . h(implode(' • ', array_map(fn($k,$v)=>"$k: $v", array_keys($totals['pilarPorModelo']), $totals['pilarPorModelo']))) . ' — total ' . $totals['blocosPilar'] . ' (' . $totals['blocosPilarComPerda'] . ' com perda)</td></tr>';
    echo '<tr><td>Total de blocos</td><td><strong>' . $totals['blocosSemPerda'] . '</strong> (' . $totals['blocosComPerda'] . ' com ' . fmt((float)$proj['waste'], 0) . '% de perda)</td></tr>';
    echo '<tr><td>Graute / Argamassa / Aço</td><td>' . $totals['grautePontos'] . ' pontos • ' . fmt($totals['grauteM3'], 3) . ' m³ • ' . fmt($totals['argamassaM3'], 3) . ' m³ • ' . fmt($totals['acoKg'], 1) . ' kg</td></tr></table></div>';
    layout_foot(); exit;
}

// ---------- Catálogo ----------
if ($p === 'catalogo') {
    layout_head('Catálogo de blocos — ' . $proj['name']);
    $cat = bloco_estrutural_classes();
    echo '<h1>Catálogo de blocos</h1><p class="muted">' . h('Acabamento: as linhas Vedação e Estrutural são produzidas com textura apropriada para alvenaria revestida ou aparente (folha do catálogo).') . '</p>';
    echo '<h2>Classes de resistência</h2><div class="grid">';
    foreach ($cat['classes'] as $c) echo '<div class="card"><h3>' . h($c['nome']) . '</h3><p><strong>' . h($c['fbk']) . '</strong></p><p class="muted">' . h($c['descricao']) . '</p></div>';
    echo '</div><h2>Linhas (espessura)</h2>';
    foreach ($cat['linhas'] as $linha) {
        $t = (int)$linha['espessura_cm'];
        echo '<div class="card"><h3>' . h($linha['nome']) . '</h3><p class="muted">' . h($linha['descricao']) . '</p><table class="tbl"><tr><th>Peça</th><th>Dimensões (esp. × alt. × comp.)</th><th>Uso</th></tr>';
        $pecas = [
            ['Bloco inteiro — família 39', "$t × 19 × 39", 'Peça principal da família 39 (módulo de 40 cm).'],
            ['Meio bloco — família 39', "$t × 19 × 19", 'Fecha o módulo e desencontra as juntas verticais entre fiadas.'],
            ['Bloco inteiro — família 29', "$t × 19 × 29", 'Peça principal da família 29 (módulo de 30 cm) e peça da amarração em T na 1ª fiada — sempre na vertical.'],
            ['Meio bloco — família 29', "$t × 19 × 14", 'Fecha o módulo da família 29 e desencontra as juntas.'],
            ['Bloco especial de amarração', "$t × 19 × 34", 'Cantos em L (todas as fiadas, alternando H/V), início e fim de toda parede e encontros em T da família 39 na 1ª fiada — no T sempre na vertical, só a testa. Sempre com graute.'],
            ['Bloco de amarração T — família 39', "$t × 19 × 54", 'Encontro em T da família 39, na 2ª fiada e nas pares — horizontal, CENTRALIZADO sobre a testa do bloco de 34 cm, com graute.'],
            ['Bloco de amarração T — família 29', "$t × 19 × 44", 'Encontro em T da família 29, na 2ª fiada e nas pares — horizontal, centralizado sobre a testa do bloco de 29 cm, com graute.'],
            ['Canaleta U — família 39', "$t × 19 × 39", 'Vergas, contravergas, canaleta corrida na 5ª e na 11ª fiada e cinta do topo.'],
            ['Canaleta U — família 29', "$t × 19 × 29", 'Vergas, contravergas, canaleta corrida na 5ª e na 11ª fiada e cinta do topo, na família 29.'],
        ];
        foreach ($pecas as $pc) echo '<tr><td>' . h($pc[0]) . '</td><td>' . h($pc[1]) . ' cm</td><td>' . h($pc[2]) . '</td></tr>';
        echo '</table></div>';
    }
    echo '<h2>Bloco pilar</h2><div class="grid">';
    foreach ([['19 × 19 × 19','Pilar de 19 cm ao longo da parede.'],['19 × 19 × 29','Pilar de 29 cm ao longo da parede.'],['19 × 19 × 39','Pilar de 39 cm ao longo da parede.']] as $bp)
        echo '<div class="card"><h3>Bloco pilar ' . h($bp[0]) . ' cm</h3><p class="muted">Modelo escolhido no formulário da parede. Entra nos pontos colocados manualmente e nos pontos do espaçamento (um pilar a cada X m, para muros), um por fiada em cada ponto, com graute.</p></div>';
    echo '</div><h2>Outros modelos</h2><div class="grid">';
    echo '<div class="card"><h3>Bloco J</h3><p class="muted">Peça em J para apoio de laje e fechamento lateral de vigas e cintas, sem fôrma de madeira. Dimensões: altura maior que a fiada (ex.: 19/29 × 19 × 39).</p></div>';
    echo '<div class="card"><h3>Peças pré-moldadas</h3><p class="muted">Vergas, contravergas, peitoris e soleiras pré-moldadas que complementam a modulação. Pré-M 9 cm e Pré-M 4 cm para ajuste sem cortar bloco.</p></div></div>';
    echo '<h2>Regras de amarração</h2>';
    foreach ([['Amarração em T — família 29','Bloco 14 × 29 na 1ª fiada (e nas ímpares), sempre na vertical, e 14 × 44 na 2ª fiada (e nas pares)','No encontro no meio da parede, o bloco de 44 cm é uma peça única que atravessa o encontro, cruzando o ponto da emenda, centralizada sobre a testa do bloco de 29 cm da fiada ímpar — nunca dois blocos se encontrando no ponto, e sem meio bloco ao lado da amarração.'],
        ['Amarração em T — família 39','Bloco 14 × 34 na 1ª fiada (e nas ímpares), sempre na vertical, e 14 × 54 na 2ª fiada (e nas pares)','No encontro no meio da parede, o bloco de 54 cm é uma peça única que atravessa o encontro, cruzando o ponto da emenda, centralizada sobre a testa do bloco de 34 cm da fiada ímpar (avança 20 cm para cada lado da testa na linha 14) — nunca dois blocos se encontrando no ponto.'],
        ['Amarração em L','Blocos especiais 14 × 34 em todas as fiadas, alternando a orientação a cada fiada','Nos cantos em L, o bloco especial de 34 cm entra em todas as fiadas, com graute no canto, e alterna a orientação a cada fiada: numa fiada ao longo de uma parede (horizontal) e na seguinte ao longo da parede perpendicular (vertical). O mesmo bloco de 34 cm abre e fecha toda parede nas extremidades livres.']] as $r)
        echo '<div class="card"><h3>' . h($r[0]) . '</h3><p><strong>' . h($r[1]) . '</strong></p><p class="muted">' . h($r[2]) . '</p></div>';
    layout_foot(); exit;
}

// ---------- Relatório PDF ----------
if ($p === 'relatorio') {
    layout_head('Relatório PDF — ' . $proj['name']);
    echo '<style>@media print{.topbar,.footer,.no-print{display:none!important}main{max-width:none}.page{break-after:page;page-break-after:always}}</style>';
    echo '<div class="no-print"><h1>Relatório PDF — ' . h($proj['name']) . '</h1><p class="muted">Uma página por parede, com elevação ilustrada, quantidades e a primeira fiada em 3D. Use <strong>Imprimir / Salvar como PDF</strong> no navegador.</p><button class="btn primary" onclick="window.print()">🖨️ Imprimir / Salvar como PDF</button></div>';
    if (!$inputs) { echo '<p class="muted">Nenhuma parede ainda.</p>'; layout_foot(); exit; }
    foreach ($inputs as $i => $w) {
        $m = $mods[$i];
        echo '<div class="page card"><h2>' . h($w['nome']) . ' — ' . fmt($w['comprimentoM']) . ' m × ' . fmt($m['alturaRealM']) . ' m (' . $m['fiadas'] . ' fiadas)' . ($w['divisa'] ? ' — Parede de divisa' : '') . '</h2>';
        echo elevacao_svg($w, $m, $spec, true);
        echo '<h3>Quantidades da parede</h3><table class="tbl">';
        foreach (count_rows($m, $spec) as $r) echo '<tr><td>' . h($r['label']) . '</td><td><strong>' . $r['count'] . '</strong></td></tr>';
        echo '<tr><td>Blocos pilar (' . h(pilar_label($m['pilarModelo'])) . ' cm)</td><td><strong>' . $m['blocosPilar'] . '</strong></td></tr>';
        echo '<tr><td>Total de peças (sem canaleta)</td><td><strong>' . $m['totalPecas'] . '</strong></td></tr>';
        echo '<tr><td>Graute</td><td>' . $m['grautePontos'] . ' pontos — ' . fmt($m['grauteM3'], 3) . ' m³</td></tr>';
        echo '<tr><td>Argamassa / Aço</td><td>' . fmt($m['argamassaM3'], 3) . ' m³ • ' . fmt($m['acoKg'], 1) . ' kg</td></tr></table>';
        echo '<h3>Primeira fiada em 3D — início e fim da parede</h3><p class="muted">Imagem 3D da primeira fiada modulada: a faixa de cima mostra a fiada inteira em perspectiva; abaixo, os 3 primeiros blocos do início e os 3 últimos do fim, ampliados.</p>';
        echo primeira_fiada_3d_svg($w, $m, $spec);
        echo '</div>';
    }
    echo '<div class="page card"><h2>Resumo de materiais — ' . h($proj['name']) . '</h2><table class="tbl">';
    foreach (count_rows(['counts'=>$totals['counts'],'amarrTImpar'=>$totals['amarrTImpar'],'amarrTPar'=>$totals['amarrTPar'],'extremosB34'=>$totals['extremosB34']], $spec) as $r) echo '<tr><td>' . h($r['label']) . '</td><td><strong>' . $r['count'] . '</strong></td></tr>';
    echo '<tr><td>Blocos pilar</td><td><strong>' . $totals['blocosPilar'] . '</strong> (' . $totals['blocosPilarComPerda'] . ' com perda) — por modelo: ' . h(implode(' • ', array_map(fn($k,$v)=>"$k: $v", array_keys($totals['pilarPorModelo']), $totals['pilarPorModelo']))) . '</td></tr>';
    echo '<tr><td>Total de blocos (sem canaleta)</td><td><strong>' . $totals['blocosSemPerda'] . '</strong> (' . $totals['blocosComPerda'] . ' com ' . fmt((float)$proj['waste'], 0) . '% de perda)</td></tr>';
    echo '<tr><td>Canaletas</td><td>' . $totals['counts']['canaleta'] . ' (' . $totals['canaletasComPerda'] . ' com perda)</td></tr>';
    echo '<tr><td>Graute</td><td>' . $totals['grautePontos'] . ' pontos — ' . fmt($totals['grauteM3'], 3) . ' m³</td></tr>';
    echo '<tr><td>Argamassa</td><td>' . fmt($totals['argamassaM3'], 3) . ' m³</td></tr>';
    echo '<tr><td>Aço</td><td>' . fmt($totals['acoKg'], 1) . ' kg</td></tr>';
    echo '<tr><td>Área líquida / comprimento total</td><td>' . fmt($totals['areaLiquidaM2']) . ' m² • ' . fmt($totals['comprimentoTotalM']) . ' m</td></tr></table>';
    echo '<p class="muted">Cálculo estimativo a partir da modulação das paredes. Confirmar com o responsável técnico antes de comprar.</p></div>';
    layout_foot(); exit;
}

// ---------- Construção 3D ----------
if ($p === 'construcao3d') {
    layout_head('Construção 3D — ' . $proj['name']);
    echo '<h1>Construção 3D — ' . h($proj['name']) . '</h1>';
    echo '<p class="muted">A construção é montada bloco a bloco, com as cores da elevação, portas/janelas, graute e pilares na altura de cada um. Arraste para girar, scroll para zoom, botão direito para mover a vista.</p>';
    echo '<div class="card"><div id="view3d" style="height:560px;position:relative"></div>';
    echo '<p><button class="btn" id="btnMove">Mover paredes: desligado</button> <button class="btn" data-rot="-15">−15°</button> <button class="btn" data-rot="15">+15°</button> <button class="btn" data-rot="90">90°</button> <button class="btn" data-view="geral">Vista geral</button> <button class="btn" data-view="cima">De cima</button> <button class="btn" data-view="frente">De frente</button> <button class="btn" id="btnAuto">Giro automático: desligado</button> <button class="btn primary" id="btnSalvarLayout">Salvar posição das paredes</button></p>';
    echo '<p id="snapLabel" class="muted"></p><p id="msg3d" class="muted"></p>';
    echo '<div id="listaUnioes"></div>';
    echo '<p class="muted">Com “Mover paredes” ligado, clique numa parede e arraste-a pelo chão. Ao encostar ponta com ponta forma <strong>União em L</strong>; ponta no meio de outra parede forma <strong>União em T</strong> — a união é registrada nos encontros e vale para a modulação. Afastar a parede desfaz a união daquele par.</p></div>';
    $data3d = [];
    foreach ($inputs as $i => $w) $data3d[] = ['id'=>(int)$wallRows[$i]['id'],'wall'=>$w,'mod'=>$mods[$i],'geom'=>json_decode($wallRows[$i]['geom_json']?:'null',true)];
    echo '<script>window.DATA3D=' . json_encode($data3d, JSON_UNESCAPED_UNICODE) . ';window.SPEC3D=' . json_encode($spec) . ';window.PROJECT_ID=' . $pid . ';</script>';
    echo '<script src="https://unpkg.com/three@0.160.0/build/three.min.js"></script>';
    layout_foot(['assets/view3d.js']); exit;
}
header('Location: index.php'); exit;
