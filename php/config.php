<?php
// Construção Rápido — versão PHP (porte do artefato construcao-rapido)
// PHP 8 sem Composer, SQLite via PDO. Só bloco estrutural de concreto,
// famílias 29/39, sem scanner (removido a pedido do Augusto em 2026-12-10).
declare(strict_types=1);
date_default_timezone_set('America/Fortaleza');
session_start();
define('APP_NAME', 'Construção Rápido');
define('APP_VERSION', '1.0.0');
define('BASE_DIR', __DIR__);
define('DATA_DIR', BASE_DIR . '/data');
define('DB_FILE', DATA_DIR . '/app.db');
if (!is_dir(DATA_DIR)) { @mkdir(DATA_DIR, 0770, true); }
require_once BASE_DIR . '/lib/db.php';
require_once BASE_DIR . '/lib/auth.php';
require_once BASE_DIR . '/lib/modulacao.php';
require_once BASE_DIR . '/lib/elevacao.php';

function familias(): array {
    return [
        '39' => ['id'=>'39','nome'=>'Família 39','unidade'=>0.20,'descricao'=>'Unidade modular de 20 cm. Bloco inteiro B39 (39 cm = 2 unidades).',
            'pecas'=>[
                ['tipo'=>'inteiro','codigo'=>'B39','nome'=>'Bloco B39','comp_cm'=>39,'uso'=>'Bloco inteiro — 2 unidades modulares.'],
                ['tipo'=>'meio','codigo'=>'B19','nome'=>'Bloco B19 (meio)','comp_cm'=>19,'uso'=>'Meio bloco — 1 unidade modular. Início da 2ª fiada.'],
                ['tipo'=>'bloco54','codigo'=>'B54','nome'=>'Bloco B54','comp_cm'=>54,'uso'=>'Encontro em T: 14x54 na fiada seguinte à de 14x34, com graute no encontro.'],
                ['tipo'=>'bloco34','codigo'=>'B34','nome'=>'Bloco B34','comp_cm'=>34,'uso'=>'Encontros em L (14x34 em todas as fiadas) e em T (14x34 numa fiada e 14x54 na seguinte). Sempre com graute no encontro.'],
                ['tipo'=>'canaleta','codigo'=>'U39','nome'=>'Bloco canaleta (U)','comp_cm'=>39,'uso'=>'Vergas, contravergas e cintas de amarração.'],
                ['tipo'=>'calha','codigo'=>'Calha B19','nome'=>'Bloco calha B19','comp_cm'=>19,'uso'=>'Bloco canaleta (calha) de 19 cm.'],
                ['tipo'=>'blocoJ','codigo'=>'J B19','nome'=>'Bloco J B19','comp_cm'=>19,'uso'=>'Bloco em J de 19 cm — vergas e cintas de amarração, com apoio lateral.'],
                ['tipo'=>'prem9','codigo'=>'Pré-M 9','nome'=>'Elemento pré-moldado 9 cm','comp_cm'=>9,'uso'=>'Elemento pré-moldado de ajuste de 9 cm.'],
                ['tipo'=>'prem4','codigo'=>'Pré-M 4','nome'=>'Elemento pré-moldado 4 cm','comp_cm'=>4,'uso'=>'Elemento pré-moldado de ajuste de 4 cm.'],
            ]],
        '29' => ['id'=>'29','nome'=>'Família 29','unidade'=>0.15,'descricao'=>'Unidade modular de 15 cm. Bloco inteiro B29 (29 cm = 2 unidades).',
            'pecas'=>[
                ['tipo'=>'inteiro','codigo'=>'B29','nome'=>'Bloco B29','comp_cm'=>29,'uso'=>'Bloco inteiro — 2 unidades modulares.'],
                ['tipo'=>'meio','codigo'=>'B14','nome'=>'Bloco B14 (meio)','comp_cm'=>14,'uso'=>'Meio bloco — 1 unidade modular. Início da 2ª fiada.'],
                ['tipo'=>'bloco44','codigo'=>'B44','nome'=>'Bloco B44','comp_cm'=>44,'uso'=>'Encontro em T: 14x44 na fiada seguinte à de 14x29, com graute no encontro.'],
                ['tipo'=>'bloco34','codigo'=>'B34','nome'=>'Bloco B34','comp_cm'=>34,'uso'=>'Encontros em L e T com bloco de 14 cm.'],
                ['tipo'=>'canaleta','codigo'=>'U29','nome'=>'Bloco canaleta (U)','comp_cm'=>29,'uso'=>'Vergas, contravergas e cintas de amarração.'],
                ['tipo'=>'calha','codigo'=>'Calha B19','nome'=>'Bloco calha B19','comp_cm'=>19,'uso'=>'Bloco canaleta (calha) de 19 cm.'],
                ['tipo'=>'blocoJ','codigo'=>'J B19','nome'=>'Bloco J B19','comp_cm'=>19,'uso'=>'Bloco em J de 19 cm.'],
                ['tipo'=>'prem9','codigo'=>'Pré-M 9','nome'=>'Elemento pré-moldado 9 cm','comp_cm'=>9,'uso'=>'Elemento pré-moldado de ajuste de 9 cm.'],
                ['tipo'=>'prem4','codigo'=>'Pré-M 4','nome'=>'Elemento pré-moldado 4 cm','comp_cm'=>4,'uso'=>'Elemento pré-moldado de ajuste de 4 cm.'],
            ]],
    ];
}
function familia_info(string $id): array { $f=familias(); return $f[$id] ?? $f['39']; }

function bloco_estrutural_classes(): array {
    return [
        'classes'=>[
            ['nome'=>'Classe A e B','fbk'=>'fbk ≥ 4,0 MPa até 18 MPa','descricao'=>'Bloco estrutural classe A (alvenaria externa sem revestimento) e classe B (interna ou externa com revestimento). Resistência característica à compressão de 4,0 até 18 MPa.'],
            ['nome'=>'Classe C','fbk'=>'fbk ≥ 3,0 MPa','descricao'=>'Bloco classe C para vedação e alvenaria de menor solicitação. Resistência característica à compressão mínima de 3,0 MPa.'],
        ],
        'linhas'=>[
            ['nome'=>'Linha 19','espessura_cm'=>19,'descricao'=>'Blocos de 19 cm de espessura: inteiro 19x19x39, meio 19x19x19, canaleta 19x19x39 e compensador 19x19x9.'],
            ['nome'=>'Linha 14','espessura_cm'=>14,'descricao'=>'Blocos de 14 cm de espessura: inteiro 14x19x39, meio 14x19x19, canaleta 14x19x39, B34 (14x19x34), B44 (14x19x44) e B54 (14x19x54).'],
            ['nome'=>'Linha 9','espessura_cm'=>9,'descricao'=>'Blocos de 9 cm de espessura: inteiro 9x19x39 e meio 9x19x19.'],
        ],
        'pilar'=>['nome'=>'Bloco Pilar','descricao'=>'Bloco pilar (19x19x19, 19x19x29 e 19x19x39 cm) — forma o furo vertical para pilar de graute armado no encontro das paredes.'],
    ];
}
function amarracao_detalhe(string $familiaId, string $tipo): array {
    $tipo = strtoupper($tipo)==='L' ? 'L' : 'T';
    if ($familiaId==='29') return ['familia'=>'29','tipo'=>$tipo,'graute'=>true,
        'fiada_impar'=>['codigo'=>'B29','dimensoes'=>'14x29','comp_cm'=>29],
        'fiada_par'=>['codigo'=>'B44','dimensoes'=>'14x44','comp_cm'=>44],
        'descricao'=> $tipo==='L' ? 'Amarração em L (família 29): blocos especiais 14x29 numa fiada e 14x44 na fiada seguinte, sempre com graute no encontro.' : 'Amarração em T (família 29): blocos 14x29 numa fiada e 14x44 na fiada seguinte, sempre com graute no encontro.'];
    if ($tipo==='L') return ['familia'=>'39','tipo'=>'L','graute'=>true,
        'fiada_impar'=>['codigo'=>'B34','dimensoes'=>'14x34','comp_cm'=>34],
        'fiada_par'=>['codigo'=>'B34','dimensoes'=>'14x34','comp_cm'=>34],
        'descricao'=>'Amarração em L (família 39): blocos especiais 14x34 em todas as fiadas, sempre com graute no encontro.'];
    return ['familia'=>'39','tipo'=>'T','graute'=>true,
        'fiada_impar'=>['codigo'=>'B34','dimensoes'=>'14x34','comp_cm'=>34],
        'fiada_par'=>['codigo'=>'B54','dimensoes'=>'14x54','comp_cm'=>54],
        'descricao'=>'Amarração em T (família 39): blocos 14x34 numa fiada e 14x54 na fiada seguinte, sempre com graute no encontro.'];
}
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
function fmt(float $n, int $d = 2): string { return number_format($n, $d, ',', '.'); }
function csrf_token(): string { if (empty($_SESSION['csrf'])) $_SESSION['csrf']=bin2hex(random_bytes(32)); return $_SESSION['csrf']; }
function csrf_check(string $t): bool { return isset($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $t); }
