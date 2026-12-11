<?php
// Motor de modulação — porte fiel de client/src/lib/modulation.ts do artefato.
// Regras: B34 sempre início/fim; L alterna H/V a cada fiada; T: B34 sempre
// vertical (só a testa) nas ímpares e B54 centrado nas pares; canaleta corrida
// na 5ª/11ª fiada e na cinta do topo sem amarração; graute nos cantos,
// encontros, extremidades de vãos e a cada 1,20 m; pilar só manual/espaçamento,
// nunca automático em cantos/encontros; sem compensador encostado em pilar.
declare(strict_types=1);
const MOD_EPS = 0.6;
function piece_set(array $spec): array {
    if (($spec['family'] ?? '39') === '39') return [
        'inteiroLen'=>39,'inteiroLabel'=>'B39','meioLen'=>19,'meioLabel'=>'B19',
        'amarrLLen'=>34,'amarrLLabel'=>'B34','amarrEndLen'=>34,'amarrEndLabel'=>'B34',
        'amarrLen'=>34,'amarrLabel'=>'B34','amarrTLen'=>54,'amarrTLabel'=>'B54',
        'canaletaLabel'=>'Canaleta U 39'];
    if (($spec['family'] ?? '') === '29') return [
        'inteiroLen'=>29,'inteiroLabel'=>'B29','meioLen'=>14,'meioLabel'=>'B14',
        'amarrLLen'=>34,'amarrLLabel'=>'B34','amarrEndLen'=>34,'amarrEndLabel'=>'B34',
        'amarrLen'=>29,'amarrLabel'=>'B29','amarrTLen'=>44,'amarrTLabel'=>'B44',
        'canaletaLabel'=>'Canaleta U 29'];
    $meio = max(4, (int)round(($spec['blockL'] - $spec['joint']) / 2));
    $esp = max(9, (int)($spec['blockL'] - 5));
    return ['inteiroLen'=>(int)$spec['blockL'],'inteiroLabel'=>'Bloco inteiro','meioLen'=>$meio,'meioLabel'=>'Meio bloco',
        'amarrLLen'=>$esp,'amarrLLabel'=>'Peça especial L','amarrEndLen'=>$esp,'amarrEndLabel'=>'Peça especial de extremidade',
        'amarrLen'=>$esp,'amarrLabel'=>'Peça de amarração','amarrTLen'=>(int)($spec['blockL'] + $meio + $spec['joint']),'amarrTLabel'=>'Peça de amarração T',
        'canaletaLabel'=>'Canaleta U'];
}
const PILAR_MODELOS = ['19x19'=>19,'19x29'=>29,'19x39'=>39];
function pilar_len_cm(string $modelo): int { return PILAR_MODELOS[$modelo] ?? 39; }
function pilar_label(string $modelo): string { return 'Bloco pilar 19 × 19 × ' . pilar_len_cm($modelo); }
function module_cm(array $spec): float { return (float)$spec['blockL'] + (float)$spec['joint']; }
function course_pitch_cm(array $spec): float { return (float)$spec['blockH'] + (float)$spec['joint']; }
function pilar_fiadas_de(array $p, array $spec, int $fiadasParede): int {
    $cp = course_pitch_cm($spec);
    if (($p['alturaModo'] ?? 'parede') === 'metros' && isset($p['alturaValor']) && $p['alturaValor'] > 0)
        return max(1, (int)round(((float)$p['alturaValor'] * 100) / $cp));
    if (($p['alturaModo'] ?? 'parede') === 'fiadas' && isset($p['alturaValor']) && $p['alturaValor'] > 0)
        return max(1, (int)round((float)$p['alturaValor']));
    return $fiadasParede;
}
function pilar_pos_desc(array $p, array $spec, int $fiadasParede): string {
    $pos = round((float)$p['posCm']) . ' cm';
    if (($p['alturaModo'] ?? 'parede') === 'parede' || !isset($p['alturaValor']) || $p['alturaValor'] === null) return $pos;
    $f = pilar_fiadas_de($p, $spec, $fiadasParede);
    $m = number_format(($f * course_pitch_cm($spec)) / 100, 2, ',', '.');
    return "$pos (altura $m m — $f fiadas)";
}
function pilar_altura_desc(array $p, array $spec, int $fiadasParede): string {
    if (($p['alturaModo'] ?? 'parede') === 'parede' || !isset($p['alturaValor']) || $p['alturaValor'] === null) return '';
    $f = pilar_fiadas_de($p, $spec, $fiadasParede);
    $m = number_format(($f * course_pitch_cm($spec)) / 100, 2, ',', '.');
    return "altura $m m — $f fiadas";
}

/** Pagina um trecho contínuo de parede numa fiada, da esquerda para a direita. */
function fill_segment(float $segX0, float $segX1, array $spec, array $set, array $opts): array {
    $joint = (float)$spec['joint']; $pieces = [];
    $startL = $opts['leftConn'] === 'L'; $startT = $opts['leftConn'] === 'T';
    $startEndB34 = !$startL && !$startT && !empty($opts['startEnd']);
    $endL = $opts['rightConn'] === 'L'; $endT = $opts['rightConn'] === 'T';
    $endEndB34 = !$endL && !$endT && !empty($opts['endEnd']);
    $lLen = $opts['parity'] === 0 ? $set['amarrLLen'] : (float)$spec['blockT'];
    $lOrient = $opts['parity'] === 0 ? 'H' : 'V';
    $tShortLen = (float)$spec['blockT'];
    $makePiece = function (float $x, float $len, string $kind, string $label, ?string $orient = null) use ($opts, $set): array {
        $k = $kind; $lb = $label; $o = $orient; $cx = $x + $len / 2;
        if (!empty($opts['forceCanaleta'])) {
            if (in_array($k, ['inteiro','meio','amarrL','amarrT','amarrEnd'], true)) { $k='canaleta'; $lb=$set['canaletaLabel']; $o=null; }
        } elseif (!empty($opts['canaletaZones'])) {
            foreach ($opts['canaletaZones'] as $z) {
                if ($cx >= $z['x0'] - 1 && $cx <= $z['x1'] + 1 && in_array($k, ['inteiro','meio'], true)) { $k='canaleta'; $lb=$set['canaletaLabel']; $o=null; }
            }
        }
        return ['x'=>$x,'len'=>$len,'kind'=>$k,'label'=>$lb,'orient'=>$o];
    };
    $rightReserve = 0.0;
    if ($endL) $rightReserve = $lLen;
    elseif ($endT) $rightReserve = $opts['parity'] === 0 ? $tShortLen : $set['amarrTLen'];
    elseif ($endEndB34) $rightReserve = $set['amarrEndLen'];
    $segEnd = $segX1 - $rightReserve;

    $fillRun = function (float $from, float $midEnd, string $start, float $absorbAllowance) use ($segX0, $spec, $set, $joint, $opts, $makePiece, $startL, $startT, $startEndB34, $lLen, $lOrient, $tShortLen): array {
        $run = []; $cursor = $from;
        $push = function (float $len, string $kind, string $label, ?string $orient = null) use (&$run, &$cursor, $makePiece, $joint) {
            $run[] = $makePiece($cursor, $len, $kind, $label, $orient); $cursor += $len + $joint;
        };
        if ($start === 'tie') {
            if ($startL) $push($lLen, 'amarrL', $set['amarrLLabel'], $lOrient);
            elseif ($startT) {
                if ($opts['parity'] === 0) $push($tShortLen, 'amarrT', $set['amarrLabel'], 'V');
                else $push($set['amarrTLen'], 'amarrT', $set['amarrTLabel']);
            } elseif ($startEndB34) $push($set['amarrEndLen'], 'amarrEnd', $set['amarrEndLabel'], 'H');
        } elseif ($start === 'meioOffset') {
            if ($midEnd - $cursor >= $set['inteiroLen'] + $set['meioLen']) $push($set['meioLen'], 'meio', $set['meioLabel']);
        }
        $absorb = function (float $remaining) use (&$run, &$cursor, $midEnd, $absorbAllowance): bool {
            if ($absorbAllowance <= 0 || $remaining > $absorbAllowance + MOD_EPS) return false;
            $commons = [];
            foreach ($run as $i => $p) if (!in_array($p['kind'], ['amarrL','amarrT','amarrEnd'], true)) $commons[] = $i;
            if (!$commons) return false;
            $targets = $remaining <= 6 + MOD_EPS ? array_slice($commons, -1) : array_slice($commons, -3);
            $share = $remaining / count($targets); $shift = 0.0;
            foreach ($run as $i => &$p) {
                if ($shift > 0) $p['x'] += $shift;
                if (in_array($i, $targets, true)) { $p['len'] += $share; $shift += $share; }
            }
            unset($p); $cursor = $midEnd; return true;
        };
        while (true) {
            $remaining = $midEnd - $cursor;
            if ($remaining <= MOD_EPS) break;
            if ($absorb($remaining)) break;
            if ($remaining >= $set['inteiroLen'] - MOD_EPS) { $push($set['inteiroLen'], 'inteiro', $set['inteiroLabel']); continue; }
            if (abs($remaining - $set['meioLen']) <= MOD_EPS) { $push($set['meioLen'], 'meio', $set['meioLabel']); break; }
            if ($remaining > $set['meioLen'] + MOD_EPS && $remaining < $set['inteiroLen']) {
                $push($set['meioLen'], 'meio', $set['meioLabel']);
                $rest = $midEnd - $cursor;
                if ($rest > MOD_EPS && !$absorb($rest)) $push($rest, 'compensador', 'Compensador');
                break;
            }
            $push($remaining, 'compensador', 'Compensador'); break;
        }
        return $run;
    };

    $tieZones = [];
    foreach ($opts['midTs'] as $p) {
        if (!($p > $segX0 + 1 && $p < $segX1 - 1)) continue;
        if ($opts['parity'] === 0) $tieZones[] = ['start'=>$p - $tShortLen,'end'=>$p,'len'=>$tShortLen,'label'=>$set['amarrLabel'],'orient'=>'V'];
        else {
            $center = $p - $tShortLen / 2;
            $start = max($segX0, min($center - $set['amarrTLen'] / 2, $segX1 - $set['amarrTLen']));
            $tieZones[] = ['start'=>$start,'end'=>$start + $set['amarrTLen'],'len'=>$set['amarrTLen'],'label'=>$set['amarrTLabel'],'orient'=>null];
        }
    }
    usort($tieZones, fn($a,$b)=>$a['start']<=>$b['start']);
    $cursor = $segX0; $firstRun = true;
    $startKind = function () use (&$firstRun, $startL, $startT, $startEndB34, $opts): string {
        if (!$firstRun) return 'plain';
        if ($startL || $startT || $startEndB34) return 'tie';
        return $opts['parity'] === 1 ? 'meioOffset' : 'plain';
    };
    $midAllow = $opts['parity'] === 1 ? module_cm($spec) / 2 : 6;
    $leftAllow = function () use (&$firstRun, $startL, $startT, $startEndB34, $midAllow): float {
        return $firstRun ? (($startL || $startT || $startEndB34) ? 6 : 0) : $midAllow;
    };
    foreach ($tieZones as $zone) {
        $pieces = array_merge($pieces, $fillRun($cursor, $zone['start'], $startKind(), $leftAllow() + $midAllow));
        $pieces[] = $makePiece($zone['start'], $zone['len'], 'amarrT', $zone['label'], $zone['orient']);
        $cursor = $zone['end']; $firstRun = false;
    }
    $pieces = array_merge($pieces, $fillRun($cursor, $segEnd, $startKind(),
        $leftAllow() + (($endL || $endT || $endEndB34) ? 6 : 0)
        + ((!empty($opts['rightPilar']) && !empty($opts['absorverNoPilar'])) ? module_cm($spec) / 2 : 0)));
    if ($rightReserve > 0) {
        $x = $segX1 - $rightReserve;
        if ($endL) $pieces[] = $makePiece($x, $lLen, 'amarrL', $set['amarrLLabel'], $lOrient);
        elseif ($endT) {
            if ($opts['parity'] === 0) $pieces[] = $makePiece($x, $tShortLen, 'amarrT', $set['amarrLabel'], 'V');
            else $pieces[] = $makePiece($x, $rightReserve, 'amarrT', $set['amarrTLabel']);
        } elseif ($endEndB34) $pieces[] = $makePiece($x, $set['amarrEndLen'], 'amarrEnd', $set['amarrEndLabel'], 'H');
    }
    return $pieces;
}

function modulate_wall(array $wall, array $spec, float $alturaPadraoM): array {
    $set = piece_set($spec);
    $L = (float)$wall['comprimentoM'] * 100;
    $meio = [];
    foreach (($wall['encontrosMeio'] ?? []) as $p) { if (is_numeric($p) && $p > 0 && $p < $L) $meio[] = (int)round((float)$p); }
    $meio = array_values(array_unique($meio)); sort($meio);
    $atMeio = fn(float $x) => count(array_filter($meio, fn($p)=>abs($p-$x)<0.6)) > 0;
    $alturaM = $wall['alturaM'] ?? $alturaPadraoM;
    $CP = course_pitch_cm($spec);
    $fiadas = max(1, (int)round(($alturaM * 100) / $CP));
    $alturaRealM = ($fiadas * $CP) / 100;
    // Pilares manuais válidos
    $pilaresManuaisIn = []; $vistos = [];
    foreach (($wall['pilares'] ?? []) as $p) {
        if (!isset($p['posCm']) || !is_numeric($p['posCm'])) continue;
        $pos = (int)round((float)$p['posCm']);
        if ($pos < 0 || $pos > $L || in_array($pos, $vistos, true)) continue;
        $vistos[] = $pos;
        $pilaresManuaisIn[] = ['posCm'=>$pos,'alturaModo'=>$p['alturaModo']??'parede','alturaValor'=>isset($p['alturaValor'])?(float)$p['alturaValor']:null];
    }
    usort($pilaresManuaisIn, fn($a,$b)=>$a['posCm']<=>$b['posCm']);
    $pilaresManuais = array_values(array_map(fn($p)=>$p['posCm'], array_filter($pilaresManuaisIn, fn($p)=>!$atMeio((float)$p['posCm']))));
    $vaos = !empty($wall['divisa']) ? [] : ($wall['vaos'] ?? []);
    // Espaçamento
    $pilaresEspac = [];
    if (!empty($wall['pilarEspacamentoM']) && $wall['pilarEspacamentoM'] > 0) {
        $stepCm = (int)round((float)$wall['pilarEspacamentoM'] * 100);
        if ($stepCm > 0) for ($x=$stepCm; $x < $L - 0.5; $x += $stepCm) {
            $p = (int)round($x);
            if ($atMeio((float)$p)) continue;
            if (count(array_filter($pilaresManuais, fn($m)=>abs($m-$p)<1))) continue;
            $inVao=false; foreach ($vaos as $o) if ($p > $o['posCm'] && $p < $o['posCm'] + $o['larguraCm']) $inVao=true;
            if ($inVao) continue;
            $pilaresEspac[] = $p;
        }
    }
    $pontosPilar = [];
    foreach ($pilaresManuaisIn as $p) { if ($atMeio((float)$p['posCm'])) continue; $pontosPilar[]=['posCm'=>$p['posCm'],'manual'=>true,'fiadas'=>pilar_fiadas_de($p,$spec,$fiadas)]; }
    foreach ($pilaresEspac as $x) $pontosPilar[]=['posCm'=>$x,'manual'=>false,'fiadas'=>pilar_fiadas_de(['alturaModo'=>$wall['pilarEspacAlturaModo']??'parede','alturaValor'=>$wall['pilarEspacAlturaValor']??null],$spec,$fiadas)];
    usort($pontosPilar, fn($a,$b)=>$a['posCm']<=>$b['posCm']);
    $pilarLen = pilar_len_cm($wall['pilarModelo'] ?? '19x39');
    $pilarZonas = [];
    foreach ($pontosPilar as $pt) {
        $w = min($pilarLen, $L);
        $x0 = min(max(0, $pt['posCm'] - $pilarLen / 2), max(0, $L - $w));
        $pilarZonas[] = ['x0'=>$x0,'x1'=>$x0+$w,'fiadas'=>$pt['fiadas'],'alturaM'=>($pt['fiadas']*$CP)/100,'manual'=>$pt['manual'],'posCm'=>$pt['posCm']];
    }
    $areaBruta = (float)$wall['comprimentoM'] * $alturaRealM;
    $areaVaos = 0.0; foreach ($vaos as $o) $areaVaos += ((float)$o['larguraCm']/100) * ((float)$o['alturaCm']/100);
    $areaLiquida = max(0, $areaBruta - (count($vaos) > 0 ? $areaVaos : (float)($wall['descontoVaosM2'] ?? 0)));
    $fatorArea = (count($vaos)===0 && ($wall['descontoVaosM2']??0) > 0 && $areaBruta > 0) ? $areaLiquida/$areaBruta : 1;
    $canaletaCorrida = []; if ($fiadas >= 5) $canaletaCorrida[] = 4; if ($fiadas >= 11) $canaletaCorrida[] = 10;

    $buildCourses = function (array $zonas, bool $absorverNoPilar = false) use ($wall, $spec, $set, $fiadas, $L, $CP, $vaos, $meio, $canaletaCorrida): array {
        $courses = []; $counts = ['inteiro'=>0,'meio'=>0,'amarrL'=>0,'amarrT'=>0,'amarrEnd'=>0,'canaleta'=>0,'compensador'=>0];
        $compensadores = []; $amarrTImpar = 0; $amarrTPar = 0; $extremosB34 = 0;
        $atMeio = fn(float $x) => count(array_filter($meio, fn($p)=>abs($p-$x)<0.6)) > 0;
        for ($c=0; $c<$fiadas; $c++) {
            $B = $c*$CP; $T = $B+$CP; $blocked = []; $canaletaZones = [];
            foreach ($vaos as $o) {
                $x0=(float)$o['posCm']; $x1=$x0+(float)$o['larguraCm'];
                $y0 = $o['tipo']==='porta' ? 0 : (float)$o['peitorilCm']; $y1 = $y0 + (float)$o['alturaCm'];
                if ($o['tipo']==='janela' && $o['peitorilCm'] > 0) {
                    $contra = fmod((float)$o['peitorilCm'],$CP)===0.0 ? (int)((float)$o['peitorilCm']/$CP)-1 : (int)floor((float)$o['peitorilCm']/$CP);
                    if ($c === $contra) $canaletaZones[]=['x0'=>$x0,'x1'=>$x1];
                }
                $verga = fmod($y1,$CP)===0.0 ? (int)($y1/$CP) : (int)floor($y1/$CP);
                if ($c === $verga && $verga < $fiadas) $canaletaZones[]=['x0'=>$x0,'x1'=>$x1];
                if ($B >= $y0 && $T <= $y1) $blocked[]=['x0'=>$x0,'x1'=>$x1];
            }
            foreach ($zonas as $z) if ($c < $z['fiadas']) $blocked[]=['x0'=>$z['x0'],'x1'=>$z['x1']];
            $segments = []; $start = 0.0;
            usort($blocked, fn($a,$b)=>$a['x0']<=>$b['x0']);
            foreach ($blocked as $b) { if ($b['x0'] > $start) $segments[]=['x0'=>$start,'x1'=>min($b['x0'],$L)]; $start = max($start,$b['x1']); }
            if ($start < $L) $segments[]=['x0'=>$start,'x1'=>$L];
            $layoutSegs = [];
            foreach ($segments as $s) {
                if ($s['x1'] - $s['x0'] <= 1) continue;
                $rightPilar = false;
                foreach ($zonas as $z) if ($c < $z['fiadas'] && abs($s['x1'] - $z['x0']) < 0.01) $rightPilar = true;
                $pieces = fill_segment($s['x0'], $s['x1'], $spec, $set, [
                    'leftConn'=> $s['x0']===0.0 ? $wall['inicioTipo'] : 'livre',
                    'rightConn'=> $s['x1'] >= $L-0.01 ? $wall['fimTipo'] : ($atMeio($s['x1']) ? 'T' : 'livre'),
                    'parity'=> $c % 2, 'canaletaZones'=>$canaletaZones,
                    'forceCanaleta'=> $c === $fiadas-1 || in_array($c,$canaletaCorrida,true),
                    'midTs'=>array_values(array_filter($meio, fn($p)=>$p > $s['x0']+1 && $p < $s['x1']-1)),
                    'startEnd'=> $s['x0']===0.0, 'endEnd'=> $s['x1'] >= $L-0.01,
                    'rightPilar'=>$rightPilar, 'absorverNoPilar'=>$absorverNoPilar,
                ]);
                $layoutSegs[] = ['x0'=>$s['x0'],'pieces'=>$pieces];
            }
            foreach ($layoutSegs as $seg) foreach ($seg['pieces'] as $p) {
                $counts[$p['kind']]++;
                if ($p['kind']==='amarrT') { if ($c%2===0) $amarrTImpar++; else $amarrTPar++; }
                if ($p['kind']==='amarrEnd') $extremosB34++;
                if ($p['kind']==='compensador' && $c===0) $compensadores[]=$p['len'];
            }
            $courses[] = ['index'=>$c,'segments'=>$layoutSegs];
        }
        return ['courses'=>$courses,'counts'=>$counts,'amarrTImpar'=>$amarrTImpar,'amarrTPar'=>$amarrTPar,'extremosB34'=>$extremosB34,'compensadores'=>$compensadores];
    };
    $compensadoresNoPilar = function (array $b, array $zonas): int {
        $n = 0;
        foreach ($b['courses'] as $course) foreach ($course['segments'] as $seg) foreach ($seg['pieces'] as $p) {
            if ($p['kind']!=='compensador') continue;
            $end = $p['x'] + $p['len'];
            foreach ($zonas as $z) if ($course['index'] < $z['fiadas'] && (abs($end-$z['x0'])<0.5 || abs($p['x']-$z['x1'])<0.5)) { $n++; break; }
        }
        return $n;
    };
    $otimizarZonas = function (array $zonasIniciais, bool $absorver) use ($buildCourses, $compensadoresNoPilar, $spec, $L): array {
        $zonas = array_map(fn($z)=>$z, $zonasIniciais);
        $b = $buildCourses($zonas, $absorver);
        for ($pass=0; $pass<6; $pass++) {
            if ($compensadoresNoPilar($b,$zonas)===0) break;
            $melhorou = false;
            for ($zi=0; $zi<count($zonas); $zi++) {
                $atual = $compensadoresNoPilar($b,$zonas);
                if ($atual===0) break;
                $z = $zonas[$zi];
                $anterior = $zi>0 ? $zonas[$zi-1] : null; $proxima = $zi<count($zonas)-1 ? $zonas[$zi+1] : null;
                $piso = $anterior ? $anterior['x1'] : 0; $teto = $proxima ? $proxima['x0'] : $L;
                $melhorDelta = 0; $melhorRuim = $atual; $melhorBuilt = null; $melhorZonas = null;
                $modulo = module_cm($spec);
                for ($step=-(int)round($modulo*2); $step<=(int)round($modulo*2); $step++) {
                    if ($step===0) continue;
                    $d = $step*0.5; $nx0=$z['x0']+$d; $nx1=$z['x1']+$d;
                    if ($nx0 < $piso-0.001 || $nx1 > $teto+0.001) continue;
                    if ($z['x0']<=0.001 && $d>0) continue;
                    if ($z['x1']>=$L-0.001 && $d<0) continue;
                    $tentativa = array_map(fn($zz,$i)=> $i===$zi ? array_merge($zz,['x0'=>$nx0,'x1'=>$nx1]) : $zz, $zonas, array_keys($zonas));
                    $tb = $buildCourses($tentativa,$absorver);
                    $ruim = $compensadoresNoPilar($tb,$tentativa);
                    $melhor = $ruim < $melhorRuim || ($ruim===$melhorRuim && $ruim < $atual && (abs($d) < abs($melhorDelta) || (abs($d)==abs($melhorDelta) && $d < $melhorDelta)));
                    if ($melhor) { $melhorRuim=$ruim; $melhorDelta=$d; $melhorBuilt=$tb; $melhorZonas=$tentativa; }
                }
                if ($melhorZonas && $melhorBuilt && $melhorDelta!==0) { $zonas=$melhorZonas; $b=$melhorBuilt; $melhorou=true; }
            }
            if (!$melhorou) break;
        }
        return ['zonas'=>$zonas,'built'=>$b];
    };
    $faseA = $otimizarZonas($pilarZonas, false);
    $zonasFinais = $faseA['zonas']; $built = $faseA['built'];
    if ($compensadoresNoPilar($built,$zonasFinais) > 0) {
        $faseB = $otimizarZonas($zonasFinais, true);
        if ($compensadoresNoPilar($faseB['built'],$faseB['zonas']) < $compensadoresNoPilar($built,$zonasFinais)) { $zonasFinais=$faseB['zonas']; $built=$faseB['built']; }
    }
    $courses=$built['courses']; $counts=$built['counts']; $compensadores=$built['compensadores'];
    $amarrTImpar=$built['amarrTImpar']; $amarrTPar=$built['amarrTPar']; $extremosB34=$built['extremosB34'];
    if ($fatorArea < 1) {
        foreach ($counts as $k=>$v) $counts[$k]=(int)round($v*$fatorArea);
        $amarrTImpar=(int)round($amarrTImpar*$fatorArea); $amarrTPar=(int)round($amarrTPar*$fatorArea); $extremosB34=(int)round($extremosB34*$fatorArea);
    }
    // Graute
    $grauteXs = [];
    if ($wall['inicioTipo']!=='livre') $grauteXs[] = (float)$spec['blockT']/2;
    if ($wall['fimTipo']!=='livre') $grauteXs[] = $L - (float)$spec['blockT']/2;
    foreach ($meio as $p) $grauteXs[] = (float)$p;
    foreach ($zonasFinais as $z) $grauteXs[] = ($z['x0']+$z['x1'])/2;
    foreach ($vaos as $o) { $grauteXs[]=(float)$o['posCm']; $grauteXs[]= (float)$o['posCm']+(float)$o['larguraCm']; }
    $grauteIntermediarios = 0;
    for ($x=120; $x < $L - MOD_EPS; $x += 120) {
        $inVao=false; foreach ($vaos as $o) if ($x > $o['posCm'] && $x < $o['posCm']+$o['larguraCm']) $inVao=true;
        if ($inVao) continue;
        $perto=false; foreach ($grauteXs as $gx) if (abs($gx-$x)<15) $perto=true;
        if ($perto) continue;
        $grauteXs[]=(float)$x; $grauteIntermediarios++;
    }
    sort($grauteXs);
    $grauteUnicos=[]; foreach ($grauteXs as $x) { $dup=false; foreach ($grauteUnicos as $gx) if (abs($gx-$x)<1) $dup=true; if (!$dup) $grauteUnicos[]=$x; }
    $grauteXs=$grauteUnicos; $grautePontos=count($grauteXs);
    $blocosPilarManuais=0; $blocosPilarEspac=0;
    foreach ($pontosPilar as $p) { if ($p['manual']) $blocosPilarManuais+=$p['fiadas']; else $blocosPilarEspac+=$p['fiadas']; }
    $blocosPilar=$blocosPilarManuais+$blocosPilarEspac;
    $celulaM2 = pow(max(4,(float)$spec['blockT']-4)/100, 2);
    $alturaPorPontoPilar=[]; foreach ($zonasFinais as $z) $alturaPorPontoPilar[(int)round(($z['x0']+$z['x1'])/2)]=$z['alturaM'];
    $somaAlturasGraute=0.0; foreach ($grauteUnicos as $x) $somaAlturasGraute += $alturaPorPontoPilar[(int)round($x)] ?? $alturaRealM;
    $grauteM3=$somaAlturasGraute*$celulaM2;
    $totalPecasBruto=array_sum($counts);
    $juntasHorizontais=$fiadas*(float)$wall['comprimentoM']*((float)$spec['joint']/100)*((float)$spec['blockT']/100);
    $juntasVerticais=$totalPecasBruto*((float)$spec['blockH']/100)*((float)$spec['joint']/100)*((float)$spec['blockT']/100)*0.5;
    $argamassaM3=($juntasHorizontais+$juntasVerticais)*$fatorArea;
    $acoKg=$somaAlturasGraute*0.617;
    $avisos=[];
    if ($compensadores) $avisos[]='Comprimento fora do módulo de '.module_cm($spec).' cm: apareceu compensador de '.implode(', ',array_map(fn($v)=>round($v).' cm',$compensadores)).' na primeira fiada. Ajuste o comprimento da parede para o módulo — nunca corte o bloco.';
    if ($wall['inicioTipo']==='L' || $wall['fimTipo']==='L') $avisos[]="Amarração em L do catálogo: bloco especial {$set['amarrLLabel']} ({$spec['blockT']} × {$spec['blockH']} × {$set['amarrLLen']} cm) em todas as fiadas do canto, com graute, alternando a orientação a cada fiada — nas fiadas ímpares ele corre ao longo desta parede (horizontal, {$set['amarrLLen']} cm) e nas pares ao longo da parede perpendicular (vertical), aparecendo nesta parede só pela testa ({$spec['blockT']} cm).";
    if ($wall['inicioTipo']==='livre' || $wall['fimTipo']==='livre') $avisos[]="Extremidade livre: o {$set['amarrEndLabel']} ({$spec['blockT']} × {$spec['blockH']} × {$set['amarrEndLen']} cm) é sempre o início e o fim da parede — primeira e última peça de cada fiada nas extremidades sem encontro, ao longo da parede.";
    if ($wall['inicioTipo']==='T' || $wall['fimTipo']==='T') $avisos[]="Amarração em T do catálogo: {$set['amarrLabel']} ({$spec['blockT']} × {$spec['blockH']} × {$set['amarrLen']} cm) na 1ª fiada e nas ímpares, SEMPRE NA VERTICAL; {$set['amarrTLabel']} ({$spec['blockT']} × {$spec['blockH']} × {$set['amarrTLen']} cm) na 2ª fiada e nas pares, na horizontal ao longo da parede, centralizado sobre o {$set['amarrLabel']}; com graute no encontro.";
    if ($meio) $avisos[]='Encontro em T no meio da parede aos '.implode(', ',array_map(fn($p)=>"$p cm",$meio))." do início: amarração em T do catálogo ({$set['amarrLabel']} na 1ª fiada e nas ímpares, SEMPRE NA VERTICAL; {$set['amarrTLabel']} na 2ª fiada e nas pares, em peça única atravessando o ponto do encontro e CENTRALIZADA sobre a testa do {$set['amarrLabel']}), com graute no ponto do encontro.";
    $manuaisValidos = array_filter($pilaresManuaisIn, fn($p)=>!$atMeio((float)$p['posCm']));
    if ($manuaisValidos) $avisos[]='Bloco pilar colocado manualmente aos '.implode(', ',array_map(fn($p)=>pilar_pos_desc($p,$spec,$fiadas),$manuaisValidos)).' do início: '.pilar_label($wall['pilarModelo']??'19x39').' cm, um por fiada da coluna em cada ponto, com graute no ponto. Pilar no início da parede nunca se move: a coluna é sempre o primeiro elemento, na posição 0, sem nenhuma peça antes dela; pilar no fim é sempre o último elemento, sem nada depois dele. Cantos e encontros não ganham bloco pilar automático.';
    if (!empty($wall['pilarEspacamentoM']) && $wall['pilarEspacamentoM'] > 0) {
        if ($pilaresEspac) {
            $altEspac = pilar_altura_desc(['alturaModo'=>$wall['pilarEspacAlturaModo']??'parede','alturaValor'=>$wall['pilarEspacAlturaValor']??null],$spec,$fiadas);
            $avisos[]='Pilares pelo espaçamento de '.number_format((float)$wall['pilarEspacamentoM'],2,',','.').' m: pontos aos '.implode(', ',array_map(fn($p)=>"$p cm",$pilaresEspac)).' do início — '.pilar_label($wall['pilarModelo']??'19x39').' cm, um por fiada da coluna em cada ponto, com graute no ponto.'.($altEspac?" Todos os pilares do espaçamento têm altura própria: $altEspac.":'');
        } else $avisos[]='Espaçamento de pilar de '.number_format((float)$wall['pilarEspacamentoM'],2,',','.').' m informado, mas nenhum ponto caiu dentro da parede (ou todos caíram em vãos/encontros): nenhum pilar foi gerado pelo espaçamento.';
    }
    if (!empty($wall['divisa']) && !empty($wall['vaos'])) $avisos[]='Parede de divisa: portas e janelas foram ignoradas na modulação.';
    if ($fatorArea < 1) $avisos[]='Vãos lançados só como desconto de área: as quantidades desta parede são estimativas proporcionais. Detalhe os vãos para a paginação exata.';
    if ($vaos) $avisos[]='Graute sempre nas duas extremidades de cada porta e janela, além de canaleta na verga (e na contraverga das janelas).';
    if ($grauteIntermediarios > 0) $avisos[]="Pontos de graute a cada 1,20 m ao longo da parede: $grauteIntermediarios ".($grauteIntermediarios===1?'ponto intermediário':'pontos intermediários').', além dos cantos, encontros e extremidades de portas e janelas.';
    $corridaDesc=[]; if ($fiadas>=5) $corridaDesc[]='na 5ª fiada'; if ($fiadas>=11) $corridaDesc[]='na 11ª fiada';
    if ($corridaDesc) $avisos[]='Canaleta corrida em toda a parede '.implode(' e ',$corridaDesc).', além da cinta do topo. Nessas fiadas a canaleta passa corrida pelos encontros, sem bloco de amarração (B34/B54).';
    return ['fiadas'=>$fiadas,'alturaRealM'=>$alturaRealM,'areaBrutaM2'=>$areaBruta,'areaLiquidaM2'=>$areaLiquida,
        'courses'=>$courses,'counts'=>$counts,'amarrTImpar'=>$amarrTImpar,'amarrTPar'=>$amarrTPar,'extremosB34'=>$extremosB34,
        'totalPecas'=>$totalPecasBruto,'pilarModelo'=>$wall['pilarModelo']??'19x39','pilarManualXs'=>$pilaresManuais,
        'pilarEspacXs'=>$pilaresEspac,'pilarXs'=>array_map(fn($p)=>$p['posCm'],$pontosPilar),'pilarZonas'=>$zonasFinais,
        'blocosPilarManuais'=>$blocosPilarManuais,'blocosPilarEspac'=>$blocosPilarEspac,'blocosPilar'=>$blocosPilar,
        'grauteXs'=>$grauteXs,'grautePontos'=>$grautePontos,'grauteM3'=>$grauteM3,'argamassaM3'=>$argamassaM3,'acoKg'=>$acoKg,
        'avisos'=>$avisos,'compensadoresCm'=>$compensadores];
}
function project_totals(array $mods, array $walls, float $perdaPct): array {
    $counts=['inteiro'=>0,'meio'=>0,'amarrL'=>0,'amarrT'=>0,'amarrEnd'=>0,'canaleta'=>0,'compensador'=>0];
    $area=0.0; $blocosPilar=0; $pilarPorModelo=['19x19'=>0,'19x29'=>0,'19x39'=>0];
    $grautePontos=0; $grauteM3=0.0; $argamassaM3=0.0; $acoKg=0.0; $amarrTImpar=0; $amarrTPar=0; $extremosB34=0;
    foreach ($mods as $m) {
        foreach ($counts as $k=>$v) $counts[$k]+=$m['counts'][$k];
        $amarrTImpar+=$m['amarrTImpar']; $amarrTPar+=$m['amarrTPar']; $extremosB34+=$m['extremosB34'];
        $area+=$m['areaLiquidaM2']; $blocosPilar+=$m['blocosPilar']; $pilarPorModelo[$m['pilarModelo']]=$pilarPorModelo[$m['pilarModelo']]+$m['blocosPilar'];
        $grautePontos+=$m['grautePontos']; $grauteM3+=$m['grauteM3']; $argamassaM3+=$m['argamassaM3']; $acoKg+=$m['acoKg'];
    }
    $blocos=$counts['inteiro']+$counts['meio']+$counts['amarrL']+$counts['amarrT']+$counts['amarrEnd']+$counts['compensador'];
    $fator=1+$perdaPct/100;
    return ['paredes'=>count($walls),'comprimentoTotalM'=>array_sum(array_map(fn($w)=>(float)$w['comprimentoM'],$walls)),
        'areaLiquidaM2'=>$area,'counts'=>$counts,'amarrTImpar'=>$amarrTImpar,'amarrTPar'=>$amarrTPar,'extremosB34'=>$extremosB34,
        'blocosSemPerda'=>$blocos,'blocosComPerda'=>(int)ceil($blocos*$fator),'canaletasComPerda'=>(int)ceil($counts['canaleta']*$fator),
        'blocosPilar'=>$blocosPilar,'pilarPorModelo'=>$pilarPorModelo,'blocosPilarComPerda'=>(int)ceil($blocosPilar*$fator),
        'grautePontos'=>$grautePontos,'grauteM3'=>$grauteM3,'argamassaM3'=>$argamassaM3,'acoKg'=>$acoKg];
}
function piece_labels(array $spec): array {
    $set=piece_set($spec); $dim=fn($len)=>"{$spec['blockT']} × {$spec['blockH']} × $len cm";
    return ['inteiro'=>"{$set['inteiroLabel']} (inteiro) — ".$dim($set['inteiroLen']),
        'meio'=>"{$set['meioLabel']} (meio bloco) — ".$dim($set['meioLen']),
        'amarrL'=>"{$set['amarrLLabel']} (amarração L — em todas as fiadas, alternando horizontal e vertical a cada fiada) — ".$dim($set['amarrLLen']),
        'amarrEnd'=>"{$set['amarrEndLabel']} (início e fim de parede — extremidade livre, em todas as fiadas) — ".$dim($set['amarrEndLen']),
        'amarrT'=>"{$set['amarrLabel']}/{$set['amarrTLabel']} (amarração T: {$set['amarrLabel']} na 1ª fiada, sempre na vertical — só a testa de {$spec['blockT']} cm nesta parede —, {$set['amarrTLabel']} na 2ª, horizontal e centralizado sobre ele) — ".$dim($set['amarrLen']).' / '.$dim($set['amarrTLen']),
        'canaleta'=>"{$set['canaletaLabel']} — ".$dim($set['inteiroLen']),
        'compensador'=>'Compensador (fora do módulo)'];
}
function tie_course_labels(array $spec): array {
    $set=piece_set($spec); $dim=fn($len)=>"{$spec['blockT']} × {$spec['blockH']} × $len cm";
    return ['impar'=>"{$set['amarrLabel']} (amarração T — 1ª fiada e ímpares, sempre na vertical: nesta parede só a testa de {$spec['blockT']} cm) — ".$dim($set['amarrLen']),
        'par'=>"{$set['amarrTLabel']} (amarração T — 2ª fiada e pares, horizontal, centralizado sobre o {$set['amarrLabel']}) — ".$dim($set['amarrTLen'])];
}
function count_rows(array $src, array $spec): array {
    $labels=piece_labels($spec); $tie=tie_course_labels($spec);
    return [
        ['label'=>$labels['inteiro'],'count'=>$src['counts']['inteiro']],
        ['label'=>$labels['meio'],'count'=>$src['counts']['meio']],
        ['label'=>$labels['amarrL'],'count'=>$src['counts']['amarrL']],
        ['label'=>$labels['amarrEnd'],'count'=>$src['extremosB34']],
        ['label'=>$tie['impar'],'count'=>$src['amarrTImpar']],
        ['label'=>$tie['par'],'count'=>$src['amarrTPar']],
        ['label'=>$labels['canaleta'],'count'=>$src['counts']['canaleta']],
        ['label'=>$labels['compensador'],'count'=>$src['counts']['compensador']],
    ];
}
/** Validação de parede (porte de assertWallRules do servidor do artefato + WallForm). Retorna string de erro ou null. */
function validate_wall(array $w): ?string {
    if (!empty($w['divisa']) && !empty($w['vaos'])) return 'Parede de divisa não pode ter porta nem janela. Remova os vãos ou desmarque a divisa.';
    $nome = trim($w['nome'] ?? '');
    if ($nome === '') return 'Dê um nome para a parede (ex.: Parede da sala).';
    $comp = (float)($w['comprimentoM'] ?? 0);
    if ($comp < 0.2 || $comp > 1000) return 'O comprimento da parede vai de 0,20 m a 1000 m. Confira se você digitou em metros, não em centímetros (ex.: 4 para 4 m, não 400).';
    if (isset($w['alturaM']) && $w['alturaM'] !== null && ((float)$w['alturaM'] < 0.2 || (float)$w['alturaM'] > 30)) return 'A altura específica vai de 0,20 m a 30 m. Confira se você digitou em metros.';
    $wallCm = $comp * 100;
    foreach (($w['vaos'] ?? []) as $o) {
        if (!isset($o['posCm'],$o['larguraCm']) || (float)$o['posCm'] < 0 || (float)$o['larguraCm'] <= 0) return 'Confira a posição e a largura dos vãos (em cm, a partir do início da parede).';
        if ((float)$o['posCm'] + (float)$o['larguraCm'] > $wallCm + 0.5) return 'Um vão ultrapassa o fim da parede. Confira a posição e a largura.';
        if (($o['tipo'] ?? '') === 'janela' && ((float)($o['alturaCm']??0) <= 0 || (float)($o['peitorilCm']??0) < 0)) return 'Confira a altura e o peitoril da janela (em cm).';
    }
    foreach (($w['encontrosMeio'] ?? []) as $m) {
        $p = (float)$m;
        if ($p <= 0 || $p >= $wallCm) return 'Um encontro no meio da parede está fora dela. Confira a posição do encontro (em cm, a partir do início da parede).';
        foreach (($w['vaos'] ?? []) as $o) if ($p > (float)$o['posCm'] && $p < (float)$o['posCm'] + (float)$o['larguraCm']) return 'Um encontro no meio cai dentro de uma porta ou janela. Mova o encontro ou o vão.';
    }
    $vistosMid = []; foreach (($w['encontrosMeio'] ?? []) as $m) { foreach ($vistosMid as $v) if (abs((float)$m-$v)<1) return 'Há dois encontros no meio praticamente no mesmo ponto. Deixe um só.'; $vistosMid[]=(float)$m; }
    $plen = pilar_len_cm($w['pilarModelo'] ?? '19x39');
    $vistosP = [];
    foreach (($w['pilares'] ?? []) as $p) {
        $pos = (float)($p['posCm'] ?? -1);
        if ($pos < 0 || $pos > $wallCm + 0.5) return 'Um bloco pilar manual está fora da parede. Confira a posição do pilar (em cm, a partir do início da parede — 0 é o início).';
        foreach ($vistosP as $v) if (abs($pos-$v)<1) return 'Há dois blocos pilar manuais praticamente no mesmo ponto. Deixe um só.';
        $vistosP[] = $pos;
        if (($p['alturaModo']??'parede')==='metros' && (!isset($p['alturaValor']) || (float)$p['alturaValor'] < 0.2 || (float)$p['alturaValor'] > 30)) return 'A altura do pilar em metros vai de 0,20 m a 30 m. Confira o valor (ex.: 2,80).';
        if (($p['alturaModo']??'parede')==='fiadas' && (!isset($p['alturaValor']) || (float)$p['alturaValor'] < 1 || (float)$p['alturaValor'] > 500 || abs((float)$p['alturaValor']-round((float)$p['alturaValor']))>0.001)) return 'A altura do pilar em fiadas é um número inteiro de 1 a 500 fiadas. Confira o valor informado.';
        $half=$plen/2; $zx0=max(0,$pos-$half); $zx1=min($wallCm,$pos+$half);
        foreach (($w['vaos'] ?? []) as $o) if ($zx0 < (float)$o['posCm']+(float)$o['larguraCm']-0.5 && $zx1 > (float)$o['posCm']+0.5) return 'A coluna de um bloco pilar cai dentro de uma porta ou janela. Mova o pilar ou o vão.';
        foreach (($w['encontrosMeio'] ?? []) as $m) if (abs((float)$m-$pos)<1) return 'Já existe bloco pilar no encontro em T deste ponto. Remova o pilar manual ou mova a posição.';
    }
    if (!empty($w['pilarEspacamentoM']) && ((float)$w['pilarEspacamentoM'] < 0.5 || (float)$w['pilarEspacamentoM'] > 100)) return 'O espaçamento dos pilares vai de 0,5 m a 100 m (ex.: 3 para um pilar a cada 3 m).';
    if (($w['pilarEspacAlturaModo']??'parede')==='metros' && (!isset($w['pilarEspacAlturaValor']) || (float)$w['pilarEspacAlturaValor'] < 0.2 || (float)$w['pilarEspacAlturaValor'] > 30)) return 'A altura dos pilares do espaçamento em metros vai de 0,20 m a 30 m. Confira o valor informado.';
    if (($w['pilarEspacAlturaModo']??'parede')==='fiadas' && (!isset($w['pilarEspacAlturaValor']) || (float)$w['pilarEspacAlturaValor'] < 1 || (float)$w['pilarEspacAlturaValor'] > 500 || abs((float)$w['pilarEspacAlturaValor']-round((float)$w['pilarEspacAlturaValor']))>0.001)) return 'A altura dos pilares do espaçamento em fiadas é um número inteiro de 1 a 500 fiadas. Confira o valor informado.';
    return null;
}
/** Pontos de pilar gerados por um espaçamento (para o botão "Gerar pontos do espaçamento na lista"). */
function pilares_do_espacamento(array $w): array {
    $wallCm = (float)$w['comprimentoM'] * 100; $out = [];
    if (empty($w['pilarEspacamentoM']) || (float)$w['pilarEspacamentoM'] <= 0) return $out;
    $step = (int)round((float)$w['pilarEspacamentoM'] * 100);
    $manuais = array_map(fn($p)=>(float)$p['posCm'], $w['pilares'] ?? []);
    $meio = array_map(fn($m)=>(float)$m, $w['encontrosMeio'] ?? []);
    $half = pilar_len_cm($w['pilarModelo'] ?? '19x39') / 2;
    for ($x=$step; $x < $wallCm - 0.5; $x += $step) {
        $p = (int)round($x);
        if (count(array_filter($meio, fn($m)=>abs($m-$p)<1))) continue;
        if (count(array_filter($manuais, fn($m)=>abs($m-$p)<1))) continue;
        $inVao=false; foreach (($w['vaos'] ?? []) as $o) if ($p > (float)$o['posCm'] && $p < (float)$o['posCm']+(float)$o['larguraCm']) $inVao=true;
        if ($inVao) continue;
        $zx0=max(0,$p-$half); $zx1=min($wallCm,$p+$half);
        foreach (($w['vaos'] ?? []) as $o) if ($zx0 < (float)$o['posCm']+(float)$o['larguraCm']-0.5 && $zx1 > (float)$o['posCm']+0.5) { $inVao=true; break; }
        if ($inVao) continue;
        $out[] = ['posCm'=>$p,'alturaModo'=>$w['pilarEspacAlturaModo']??'parede','alturaValor'=>$w['pilarEspacAlturaValor']??null];
    }
    return $out;
}
/** Contatos L/T entre paredes colocadas no 3D (porte de pairContacts/allContacts). $list: [['id'=>, 'px'=>,'pz'=>,'angle'=>rad,'comprimentoM'=>]] */
function contatos_3d(array $list, float $eps = 0.35): array {
    $ends = function ($p) { return [['x'=>$p['px'],'z'=>$p['pz']], ['x'=>$p['px']+cos($p['angle'])*(float)$p['comprimentoM'],'z'=>$p['pz']+sin($p['angle'])*(float)$p['comprimentoM']]]; };
    $proj = function ($pt, $p) use ($ends) { [$a,$b]=$ends($p); $dx=$b['x']-$a['x']; $dz=$b['z']-$a['z']; $len2=$dx*$dx+$dz*$dz?:1; $tRaw=(($pt['x']-$a['x'])*$dx+($pt['z']-$a['z'])*$dz)/$len2; $t=min(1,max(0,$tRaw)); return ['t'=>$t,'dist'=>hypot($pt['x']-($a['x']+$dx*$t), $pt['z']-($a['z']+$dz*$t))]; };
    $out = [];
    for ($i=0;$i<count($list);$i++) for ($j=$i+1;$j<count($list);$j++) {
        $ea=$ends($list[$i]); $eb=$ends($list[$j]); $lDone=[];
        for ($ai=0;$ai<2;$ai++) for ($bj=0;$bj<2;$bj++) if (hypot($ea[$ai]['x']-$eb[$bj]['x'],$ea[$ai]['z']-$eb[$bj]['z']) <= $eps) { $out[]=['kind'=>'L','a'=>$list[$i]['id'],'aEnd'=>$ai,'b'=>$list[$j]['id'],'bEnd'=>$bj]; $lDone[]="$ai-$bj"; }
        for ($ai=0;$ai<2;$ai++) {
            if (in_array("$ai-0",$lDone)||in_array("$ai-1",$lDone)) continue;
            $pr=$proj($ea[$ai],$list[$j]);
            if ($pr['dist']<=$eps && $pr['t']>0.02 && $pr['t']<0.98) { $pos=(int)round($pr['t']*(float)$list[$j]['comprimentoM']*100); if ($pos>20 && $pos<(float)$list[$j]['comprimentoM']*100-20) $out[]=['kind'=>'T','endWall'=>$list[$i]['id'],'end'=>$ai,'midWall'=>$list[$j]['id'],'midPosCm'=>$pos]; }
        }
        for ($bj=0;$bj<2;$bj++) {
            if (in_array("0-$bj",$lDone)||in_array("1-$bj",$lDone)) continue;
            $pr=$proj($eb[$bj],$list[$i]);
            if ($pr['dist']<=$eps && $pr['t']>0.02 && $pr['t']<0.98) { $pos=(int)round($pr['t']*(float)$list[$i]['comprimentoM']*100); if ($pos>20 && $pos<(float)$list[$i]['comprimentoM']*100-20) $out[]=['kind'=>'T','endWall'=>$list[$j]['id'],'end'=>$bj,'midWall'=>$list[$i]['id'],'midPosCm'=>$pos]; }
        }
    }
    return $out;
}
