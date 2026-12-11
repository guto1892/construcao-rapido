<?php
declare(strict_types=1);
function layout_head(string $title, array $extraJs = []): void {
    $u = current_user(); $p = $_GET['p'] ?? 'home'; $pid = (int)($_GET['project_id'] ?? 0);
    echo '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">';
    echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<title>' . h($title) . ' — Construção Rápido</title>';
    echo '<link rel="stylesheet" href="assets/style.css"></head><body>';
    echo '<header class="topbar"><a class="brand" href="index.php">🧱 <strong>Construção Rápido</strong><span>Alvenaria estrutural — bloco de concreto</span></a>';
    echo '<nav class="mainnav">';
    if ($pid > 0) {
        $q = '&project_id=' . $pid;
        foreach ([['painel','Visão geral'],['modulacao','Modulação'],['construcao3d','Construção 3D'],['catalogo','Catálogo de blocos'],['relatorio','📄 Relatório PDF']] as [$key,$label]) { $active = ($p===$key)?' class="active"':''; echo '<a href="index.php?p='.$key.$q.'"'.$active.'>'.$label.'</a>'; }
    } else {
        echo '<a href="index.php" class="active">Projetos</a>';
    }
    echo '</nav>';
    if ($u) echo '<div class="userbox"><span>'.h($u['username']).($u['role']==='admin'?' (admin)':'').'</span><a class="btn small ghost" href="index.php?p=logout">Sair</a></div>';
    else echo '<a class="btn small" href="index.php?p=login">Entrar</a>';
    echo '</header><main class="container">';
}
function layout_foot(array $extraJs = []): void {
    echo '</main><footer class="footer">Construção Rápido v' . APP_VERSION . ' • Famílias 29/39 • B34/B54 • Canaleta na 5ª e 11ª fiadas e cinta do topo • Graute a cada 1,20 m • Sem scanner</footer>';
    echo '<script>window.CSRF = "' . h(csrf_token()) . '";</script>';
    echo '<script src="assets/app.js"></script>';
    foreach ($extraJs as $j) echo '<script src="' . h($j) . '"></script>';
    echo '</body></html>';
}
function flash(): void { if (!empty($_SESSION['flash'])) { echo '<div class="flash">'.h($_SESSION['flash']).'</div>'; unset($_SESSION['flash']); } }
function flash_erro(): void { if (!empty($_SESSION['flash_erro'])) { echo '<div class="flash erro">'.h($_SESSION['flash_erro']).'</div>'; unset($_SESSION['flash_erro']); } }
