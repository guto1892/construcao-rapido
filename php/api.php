<?php
// Construção Rápido — API JSON (login + CSRF). Sem scanner.
declare(strict_types=1);
require_once __DIR__ . '/config.php';
header('Content-Type: application/json; charset=utf-8');
function out($data, int $code = 200): void { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
function need_login(): array { $u = current_user(); if (!$u) out(['error'=>'Não autenticado'], 401); return $u; }
function need_csrf(): void { $t = $_POST['csrf'] ?? ($_GET['csrf'] ?? ''); if (!csrf_check((string)$t)) out(['error'=>'CSRF inválido'], 403); }
function wall_from_post(array $src): array {
    $dec = function ($k) use ($src) { $v = json_decode($src[$k] ?? '[]', true); return is_array($v) ? $v : []; };
    $pilares = $dec('pilares');
    // Aceita também pilares como lista "pos;modo;valor" — o formulário envia JSON.
    return [
        'nome'=>trim($src['nome'] ?? ''), 'comprimentoM'=>(float)($src['comprimento_m'] ?? 0),
        'alturaM'=> ($src['altura_m'] ?? '') === '' ? null : (float)$src['altura_m'],
        'descontoVaosM2'=>(float)($src['desconto_vaos_m2'] ?? 0),
        'divisa'=>!empty($src['divisa']), 'inicioTipo'=>$src['inicio_tipo'] ?? 'livre', 'fimTipo'=>$src['fim_tipo'] ?? 'livre',
        'encontrosMeio'=>array_map(fn($m)=>(float)($m['posCm'] ?? $m), $dec('encontros_meio')),
        'pilares'=>array_map(fn($p)=>['posCm'=>(float)($p['posCm']??0),'alturaModo'=>$p['alturaModo']??'parede','alturaValor'=>isset($p['alturaValor'])&&$p['alturaValor']!==''?(float)$p['alturaValor']:null], $pilares),
        'pilarModelo'=>in_array($src['pilar_modelo']??'', ['19x19','19x29','19x39'], true) ? $src['pilar_modelo'] : '19x39',
        'pilarEspacamentoM'=> ($src['pilar_espacamento_m'] ?? '') === '' ? null : (float)$src['pilar_espacamento_m'],
        'pilarEspacAlturaModo'=>$src['pilar_espac_altura_modo'] ?? 'parede',
        'pilarEspacAlturaValor'=> ($src['pilar_espac_altura_valor'] ?? '') === '' ? null : (float)$src['pilar_espac_altura_valor'],
        'vaos'=>array_map(fn($o)=>['tipo'=>($o['tipo']??'porta')==='janela'?'janela':'porta','larguraCm'=>(float)($o['larguraCm']??0),'alturaCm'=>(float)($o['alturaCm']??0),'peitorilCm'=>(float)($o['peitorilCm']??0),'posCm'=>(float)($o['posCm']??0)], $dec('vaos')),
    ];
}
function save_wall_row(int $pid, array $w, ?int $id = null): int {
    $now = date('Y-m-d H:i:s');
    $params = [$pid, $w['nome'], $w['comprimentoM'], $w['alturaM'], $w['descontoVaosM2'], $w['divisa']?1:0,
        $w['inicioTipo'], $w['fimTipo'], json_encode($w['vaos'], JSON_UNESCAPED_UNICODE),
        json_encode(array_map(fn($p)=>['posCm'=>$p], $w['encontrosMeio']), JSON_UNESCAPED_UNICODE),
        json_encode($w['pilares'], JSON_UNESCAPED_UNICODE), $w['pilarModelo'], $w['pilarEspacamentoM'],
        $w['pilarEspacAlturaModo'], $w['pilarEspacAlturaValor']];
    if ($id) {
        $st = db()->prepare("UPDATE walls SET project_id=?, name=?, length_m=?, height_m=?, openings_area=?, boundary=?, start_conn=?, end_conn=?, openings_json=?, mid_conns_json=?, pilares_json=?, pilar_model=?, pilar_spacing_m=?, pilar_spacing_altura_modo=?, pilar_spacing_altura_valor=? WHERE id=?");
        $st->execute([...$params, $id]); return $id;
    }
    $st = db()->prepare("INSERT INTO walls (project_id, name, length_m, height_m, openings_area, boundary, start_conn, end_conn, openings_json, mid_conns_json, pilares_json, pilar_model, pilar_spacing_m, pilar_spacing_altura_modo, pilar_spacing_altura_valor, sort_order, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, (SELECT COALESCE(MAX(sort_order),0)+1 FROM walls WHERE project_id=?), ?)");
    $st->execute([...$params, $pid, $now]); return (int)db()->lastInsertId();
}
$action = $_GET['action'] ?? $_POST['action'] ?? '';
try {
    switch ($action) {
        case 'list_projects': { $u=need_login(); out(['projects'=>list_projects_for_user((int)$u['id'])]); break; }
        case 'save_project': {
            $u=need_login(); need_csrf();
            $nome=trim($_POST['name'] ?? ''); if ($nome==='') out(['error'=>'Dê um nome para o projeto.'],400);
            $fam=in_array($_POST['family']??'39',['29','39'],true)?$_POST['family']:'39';
            $line=in_array($_POST['line']??'14',['19','14','9'],true)?$_POST['line']:'14';
            $blockT = $line==='19'?19:($line==='9'?9:14);
            $blockL = $fam==='29'?29:39;
            $altura=max(0.2,min(30,(float)($_POST['wall_height']??2.8)));
            $waste=max(0,min(50,(float)($_POST['waste']??5)));
            $id=(int)($_POST['id']??0); $now=date('Y-m-d H:i:s');
            if ($id>0) {
                if (!get_project_for_user($id,(int)$u['id'])) out(['error'=>'Projeto não encontrado.'],404);
                db()->prepare("UPDATE projects SET name=?, family=?, line=?, block_l=?, block_t=?, wall_height=?, waste=?, updated_at=? WHERE id=? AND user_id=?")
                    ->execute([$nome,$fam,$line,$blockL,$blockT,$altura,$waste,$now,$id,$u['id']]);
            } else {
                db()->prepare("INSERT INTO projects (user_id,name,family,line,block_l,block_h,block_t,joint,wall_height,waste,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
                    ->execute([$u['id'],$nome,$fam,$line,$blockL,19,$blockT,1,$altura,$waste,$now,$now]);
                $id=(int)db()->lastInsertId();
            }
            out(['ok'=>true,'id'=>$id,'project'=>get_project_for_user($id,(int)$u['id'])]); break;
        }
        case 'delete_project': { $u=need_login(); need_csrf(); $id=(int)($_POST['id']??0); db()->prepare("DELETE FROM projects WHERE id=? AND user_id=?")->execute([$id,$u['id']]); out(['ok'=>true]); break; }
        case 'list_walls': {
            $u=need_login(); $pid=(int)($_GET['project_id']??0);
            if (!get_project_for_user($pid,(int)$u['id'])) out(['error'=>'Projeto não encontrado.'],404);
            $walls=list_walls($pid);
            out(['walls'=>array_map(fn($w)=>wall_row_to_input($w)+['id'=>(int)$w['id'],'geom'=>json_decode($w['geom_json']?:'null',true)], $walls)]); break;
        }
        case 'save_wall': {
            $u=need_login(); need_csrf(); $pid=(int)($_POST['project_id']??0);
            $p=get_project_for_user($pid,(int)$u['id']); if (!$p) out(['error'=>'Projeto não encontrado.'],404);
            $w=wall_from_post($_POST);
            // Comprimento digitado em cm por engano: 400 vira 4 m? Não — recusa com mensagem clara (regra do formulário).
            if ((float)($_POST['comprimento_m']??0) > 100) out(['error'=>'O comprimento da parede vai de 0,20 m a 1000 m. Confira se você digitou em metros, não em centímetros (ex.: 4 para 4 m, não 400).'],400);
            $err=validate_wall($w); if ($err) out(['error'=>$err],400);
            $id=(int)($_POST['id']??0);
            if ($id>0 && !get_wall($id,$pid)) out(['error'=>'Parede não encontrada.'],404);
            $nid=save_wall_row($pid,$w,$id>0?$id:null);
            out(['ok'=>true,'id'=>$nid]); break;
        }
        case 'delete_wall': {
            $u=need_login(); need_csrf(); $pid=(int)($_POST['project_id']??0);
            if (!get_project_for_user($pid,(int)$u['id'])) out(['error'=>'Projeto não encontrado.'],404);
            db()->prepare("DELETE FROM walls WHERE id=? AND project_id=?")->execute([(int)($_POST['id']??0),$pid]);
            out(['ok'=>true]); break;
        }
        case 'modulate': {
            $u=need_login(); $pid=(int)($_GET['project_id']??0);
            $p=get_project_for_user($pid,(int)$u['id']); if (!$p) out(['error'=>'Projeto não encontrado.'],404);
            $spec=spec_of_project($p); $walls=list_walls($pid); $inputs=[]; $mods=[];
            foreach ($walls as $row) { $in=wall_row_to_input($row); $inputs[]=$in; $mods[]=modulate_wall($in,$spec,(float)$p['wall_height']); }
            out(['spec'=>$spec,'walls'=>$inputs,'mods'=>$mods,'totals'=>project_totals($mods,$inputs,(float)$p['waste'])]); break;
        }
        case 'save_layout': {
            // Construção 3D: salva posição/ângulo das paredes (geom) e aplica
            // as uniões L/T encontradas nos encontros (início/fim e meio).
            $u=need_login(); need_csrf(); $pid=(int)($_POST['project_id']??0);
            $p=get_project_for_user($pid,(int)$u['id']); if (!$p) out(['error'=>'Projeto não encontrado.'],404);
            $updates=json_decode($_POST['updates']??'[]',true); if (!is_array($updates)) out(['error'=>'Layout inválido.'],400);
            $walls=list_walls($pid); $byId=[]; foreach ($walls as $row) $byId[(int)$row['id']]=$row;
            $placed=[];
            foreach ($updates as $up) {
                $wid=(int)($up['wallId']??0); if (!isset($byId[$wid])) continue;
                $geom=['x1'=>(float)($up['geom']['x1']??0),'y1'=>(float)($up['geom']['y1']??0),'x2'=>(float)($up['geom']['x2']??0),'y2'=>(float)($up['geom']['y2']??0)];
                db()->prepare("UPDATE walls SET geom_json=? WHERE id=? AND project_id=?")->execute([json_encode($geom),$wid,$pid]);
                $placed[]=['id'=>$wid,'px'=>(float)($up['px']??0),'pz'=>(float)($up['pz']??0),'angle'=>(float)($up['angle']??0),'comprimentoM'=>(float)$byId[$wid]['length_m']];
            }
            // Aplica uniões: L vira encontro L nas pontas tocadas; T vira
            // encontro no meio da parede do meio (posCm) + T na ponta da outra.
            $contacts=contatos_3d($placed);
            $applied=[];
            foreach ($contacts as $c) {
                if ($c['kind']==='L') {
                    foreach ([['id'=>$c['a'],'end'=>$c['aEnd']],['id'=>$c['b'],'end'=>$c['bEnd']]] as $e) {
                        $row=$byId[$e['id']]; $col=$e['end']===0?'start_conn':'end_conn';
                        if ($row[$col]==='livre') { db()->prepare("UPDATE walls SET $col='L' WHERE id=?")->execute([$e['id']]); $applied[]="União em L registrada: parede {$row['name']} ({$col})"; }
                    }
                } else {
                    $mid=$byId[$c['midWall']]; $end=$byId[$c['endWall']];
                    $mids=json_decode($mid['mid_conns_json']?:'[]',true)?:[];
                    if (!count(array_filter($mids, fn($m)=>abs((float)($m['posCm']??0)-$c['midPosCm'])<2))) {
                        $mids[]=['posCm'=>$c['midPosCm']]; db()->prepare("UPDATE walls SET mid_conns_json=? WHERE id=?")->execute([json_encode($mids),$c['midWall']]);
                        $applied[]="União em T registrada: {$end['name']} encontra {$mid['name']} aos {$c['midPosCm']} cm";
                    }
                    $col=$c['end']===0?'start_conn':'end_conn';
                    if ($end[$col]==='livre') { db()->prepare("UPDATE walls SET $col='T' WHERE id=?")->execute([$c['endWall']]); }
                }
            }
            out(['ok'=>true,'contacts'=>$contacts,'applied'=>$applied]); break;
        }
        case 'pilares_espacamento': {
            $u=need_login(); $w=wall_from_post($_POST);
            out(['pontos'=>pilares_do_espacamento($w)]); break;
        }
        default: out(['error'=>'Ação desconhecida'],400);
    }
} catch (Throwable $e) { out(['error'=>$e->getMessage()],500); }
