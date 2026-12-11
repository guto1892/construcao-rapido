<?php
// Construção Rápido — camada de dados (SQLite via PDO, isolamento por usuário)
declare(strict_types=1);
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO('sqlite:' . DB_FILE);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('PRAGMA foreign_keys = ON');
    init_db($pdo);
    return $pdo;
}
function ensure_column(PDO $pdo, string $table, string $col, string $def): void {
    $cols = $pdo->query("PRAGMA table_info($table)")->fetchAll(PDO::FETCH_ASSOC);
    foreach ($cols as $c) { if ($c['name'] === $col) return; }
    $pdo->exec("ALTER TABLE $table ADD COLUMN $col $def");
}
function init_db(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',
        created_at TEXT NOT NULL)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
        name TEXT NOT NULL, family TEXT NOT NULL DEFAULT '39',
        line TEXT NOT NULL DEFAULT '14',
        block_l REAL NOT NULL DEFAULT 39, block_h REAL NOT NULL DEFAULT 19,
        block_t REAL NOT NULL DEFAULT 14, joint REAL NOT NULL DEFAULT 1,
        wall_height REAL NOT NULL DEFAULT 2.8, waste REAL NOT NULL DEFAULT 5,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS walls (
        id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL,
        name TEXT NOT NULL, length_m REAL NOT NULL, height_m REAL,
        openings_area REAL NOT NULL DEFAULT 0, boundary INTEGER NOT NULL DEFAULT 0,
        start_conn TEXT NOT NULL DEFAULT 'livre', end_conn TEXT NOT NULL DEFAULT 'livre',
        openings_json TEXT NOT NULL DEFAULT '[]',
        mid_conns_json TEXT NOT NULL DEFAULT '[]',
        pilares_json TEXT NOT NULL DEFAULT '[]',
        pilar_model TEXT NOT NULL DEFAULT '19x39',
        pilar_spacing_m REAL,
        pilar_spacing_altura_modo TEXT NOT NULL DEFAULT 'parede',
        pilar_spacing_altura_valor REAL,
        geom_json TEXT, sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE)");
    ensure_column($pdo, 'projects', 'user_id', "INTEGER NOT NULL DEFAULT 1");
}
function get_project_for_user(int $id, int $uid): ?array {
    $st = db()->prepare("SELECT * FROM projects WHERE id = ? AND user_id = ?");
    $st->execute([$id, $uid]); $r = $st->fetch(PDO::FETCH_ASSOC); return $r ?: null;
}
function list_projects_for_user(int $uid): array {
    $st = db()->prepare("SELECT * FROM projects WHERE user_id = ? ORDER BY id DESC");
    $st->execute([$uid]); return $st->fetchAll(PDO::FETCH_ASSOC);
}
function list_walls(int $pid): array {
    $st = db()->prepare("SELECT * FROM walls WHERE project_id = ? ORDER BY sort_order, id");
    $st->execute([$pid]); return $st->fetchAll(PDO::FETCH_ASSOC);
}
function get_wall(int $id, int $pid): ?array {
    $st = db()->prepare("SELECT * FROM walls WHERE id = ? AND project_id = ?");
    $st->execute([$id, $pid]); $r = $st->fetch(PDO::FETCH_ASSOC); return $r ?: null;
}
function wall_row_to_input(array $w): array {
    return [
        'id'=>(int)$w['id'], 'nome'=>$w['name'], 'comprimentoM'=>(float)$w['length_m'],
        'alturaM'=> $w['height_m']===null||$w['height_m']==='' ? null : (float)$w['height_m'],
        'descontoVaosM2'=>(float)$w['openings_area'], 'divisa'=>(int)$w['boundary']===1,
        'inicioTipo'=>$w['start_conn'], 'fimTipo'=>$w['end_conn'],
        'encontrosMeio'=>array_values(array_map(fn($m)=>(float)($m['posCm']??0), json_decode($w['mid_conns_json']?:'[]', true)?:[])),
        'pilares'=>json_decode($w['pilares_json']?:'[]', true)?:[],
        'pilarModelo'=>$w['pilar_model'],
        'pilarEspacamentoM'=> $w['pilar_spacing_m']===null ? null : (float)$w['pilar_spacing_m'],
        'pilarEspacAlturaModo'=>$w['pilar_spacing_altura_modo'],
        'pilarEspacAlturaValor'=> $w['pilar_spacing_altura_valor']===null ? null : (float)$w['pilar_spacing_altura_valor'],
        'vaos'=>json_decode($w['openings_json']?:'[]', true)?:[],
    ];
}
function spec_of_project(array $p): array {
    $line = $p['line'] ?? '14';
    return ['family'=>$p['family'] ?? '39','line'=>$line,
        'blockL'=>(float)($p['block_l']??39),'blockH'=>(float)($p['block_h']??19),
        'blockT'=>(float)($p['block_t']??($line==='19'?19:($line==='9'?9:14))),
        'joint'=>(float)($p['joint']??1)];
}
