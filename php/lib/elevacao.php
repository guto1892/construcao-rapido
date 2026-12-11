<?php
// Elevação ilustrada em SVG (estilo da imagem de referência: inteiros azul-claro,
// cantos/encontros vermelho, meios verde, canaleta âmbar, arcos de porta azul,
// cotas vermelhas) + primeira fiada em 3D (perspectiva isométrica).
declare(strict_types=1);
const PIECE_FILL = ['inteiro'=>'#bfe6f5','meio'=>'#c9ecd4','amarrL'=>'#f6c1c1','amarrT'=>'#f2a3a3','amarrEnd'=>'#f6c1c1','canaleta'=>'#f7df9e','compensador'=>'#ffd9b0'];
const PIECE_STROKE = ['inteiro'=>'#5b9db8','meio'=>'#2f9e5f','amarrL'=>'#d43a3a','amarrT'=>'#b91c1c','amarrEnd'=>'#d43a3a','canaleta'=>'#c79a2b','compensador'=>'#e07b24'];
function elevacao_svg(array $wall, array $mod, array $spec, bool $claro = false): string {
    $L = (float)$wall['comprimentoM'] * 100; $CP = course_pitch_cm($spec);
    $fiadas = $mod['fiadas'];
    $s = min(2.0, 860 / max($L, 1)); $bh = max(14, $CP * $s * 0.9);
    $W = (int)($L * $s) + 70; $H = (int)($fiadas * $bh) + 90;
    $bg = $claro ? '#ffffff' : '#0b1626'; $txt = $claro ? '#1f2937' : '#e5e7eb';
    $svg = "<svg viewBox=\"0 0 $W $H\" width=\"100%\" style=\"background:$bg;border-radius:10px\" xmlns=\"http://www.w3.org/2000/svg\">";
    $svg .= "<text x=\"10\" y=\"20\" fill=\"$txt\" font-size=\"13\" font-weight=\"700\">" . h($wall['nome']) . " — " . fmt((float)$wall['comprimentoM']) . " m × " . fmt($mod['alturaRealM']) . " m — {$mod['fiadas']} fiadas</text>";
    $y0 = 34;
    // Pilares (coluna violeta) por trás das fiadas
    foreach ($mod['pilarZonas'] as $z) {
        $px = 40 + $z['x0'] * $s; $pw = ($z['x1'] - $z['x0']) * $s;
        $ph = min($z['fiadas'], $fiadas) * $bh;
        $py = $y0 + $fiadas * $bh - $ph;
        $svg .= "<rect x=\"$px\" y=\"$py\" width=\"$pw\" height=\"$ph\" fill=\"#e3d7fb\" stroke=\"#7c3aed\" stroke-width=\"1.5\"/><text x=\"" . ($px + $pw / 2) . "\" y=\"" . ($py + $ph / 2 + 4) . "\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"700\" fill=\"#7c3aed\">P</text>";
        if ($z['fiadas'] > $fiadas) $svg .= "<text x=\"" . ($px + $pw / 2) . "\" y=\"" . ($py - 4) . "\" text-anchor=\"middle\" font-size=\"10\" fill=\"#7c3aed\">+" . fmt($z['alturaM'] - $mod['alturaRealM']) . " m acima</text>";
    }
    foreach ($mod['courses'] as $course) {
        $y = $y0 + ($fiadas - 1 - $course['index']) * $bh;
        $svg .= "<text x=\"8\" y=\"" . ($y + $bh / 2 + 4) . "\" font-size=\"10\" fill=\"$txt\">" . ($course['index'] + 1) . "ª</text>";
        foreach ($course['segments'] as $seg) foreach ($seg['pieces'] as $p) {
            $x = 40 + $p['x'] * $s; $w = max(1.5, $p['len'] * $s);
            // Peça vertical (testa): desenha só a testa, com X
            $dispLen = (!empty($p['orient']) && $p['orient'] === 'V') ? (float)$spec['blockT'] * $s : $w;
            $dispX = $x; if (!empty($p['orient']) && $p['orient'] === 'V') $dispX = $x + ($w - $dispLen) / 2;
            $fill = PIECE_FILL[$p['kind']] ?? '#ddd'; $stroke = PIECE_STROKE[$p['kind']] ?? '#999';
            $svg .= "<rect x=\"$dispX\" y=\"$y\" width=\"$dispLen\" height=\"$bh\" fill=\"$fill\" stroke=\"$stroke\" stroke-width=\"1\"/>";
            if (!empty($p['orient']) && $p['orient'] === 'V') $svg .= "<line x1=\"$dispX\" y1=\"$y\" x2=\"" . ($dispX + $dispLen) . "\" y2=\"" . ($y + $bh) . "\" stroke=\"$stroke\" stroke-width=\"1\"/><line x1=\"" . ($dispX + $dispLen) . "\" y1=\"$y\" x2=\"$dispX\" y2=\"" . ($y + $bh) . "\" stroke=\"$stroke\" stroke-width=\"1\"/>";
            if ($p['len'] >= 30 && $dispLen > 26) $svg .= "<text x=\"" . ($dispX + $dispLen / 2) . "\" y=\"" . ($y + $bh / 2 + 3.5) . "\" text-anchor=\"middle\" font-size=\"9.5\" fill=\"#334155\">" . h($p['label']) . "</text>";
        }
    }
    // Vãos: arco de porta / retângulo de janela
    $vaos = !empty($wall['divisa']) ? [] : ($wall['vaos'] ?? []);
    foreach ($vaos as $o) {
        $x = 40 + (float)$o['posCm'] * $s; $w = (float)$o['larguraCm'] * $s;
        $yTop = $y0 + $fiadas * $bh - ((float)$o['peitorilCm'] + (float)$o['alturaCm']) / $CP * $bh;
        $hh = (float)$o['alturaCm'] / $CP * $bh;
        if ($o['tipo'] === 'porta') $svg .= "<path d=\"M $x " . ($yTop + $hh) . " L $x $yTop A " . ($w / 2) . " " . ($w / 2) . " 0 0 1 " . ($x + $w) . " $yTop L " . ($x + $w) . " " . ($yTop + $hh) . "\" fill=\"none\" stroke=\"#2563eb\" stroke-width=\"1.5\"/>";
        else $svg .= "<rect x=\"$x\" y=\"$yTop\" width=\"$w\" height=\"$hh\" fill=\"#dbeafe\" stroke=\"#2563eb\" stroke-width=\"1.5\"/>";
    }
    // Graute: pontos laranja no topo
    foreach ($mod['grauteXs'] as $gx) { $x = 40 + $gx * $s; $svg .= "<circle cx=\"$x\" cy=\"" . ($y0 - 6) . "\" r=\"3.5\" fill=\"#f97316\" stroke=\"#fff\" stroke-width=\"1\"/>"; }
    $svg .= "<line x1=\"40\" y1=\"" . ($y0 + $fiadas * $bh + 8) . "\" x2=\"" . (40 + $L * $s) . "\" y2=\"" . ($y0 + $fiadas * $bh + 8) . "\" stroke=\"#d43a3a\" stroke-width=\"1.2\"/>";
    $svg .= "<text x=\"" . (40 + $L * $s / 2) . "\" y=\"" . ($y0 + $fiadas * $bh + 26) . "\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"700\" fill=\"#d43a3a\">" . fmt((float)$wall['comprimentoM']) . " m</text>";
    $svg .= '</svg>';
    return $svg;
}
/** Primeira fiada em 3D — faixa completa em perspectiva + 3 primeiros blocos do início e 3 do fim (SVG isométrico). */
function primeira_fiada_3d_svg(array $wall, array $mod, array $spec): string {
    $L = (float)$wall['comprimentoM'] * 100;
    $els = [];
    foreach ($mod['courses'][0]['segments'] ?? [] as $seg) foreach ($seg['pieces'] as $p) $els[] = ['x0'=>$p['x'],'x1'=>$p['x']+$p['len'],'kind'=>$p['kind'],'label'=>$p['label'],'orient'=>$p['orient']??null];
    foreach ($mod['pilarZonas'] as $z) if ($z['fiadas'] > 0) $els[] = ['x0'=>$z['x0'],'x1'=>$z['x1'],'kind'=>'pilar','label'=>'Bloco pilar','orient'=>null];
    usort($els, fn($a,$b)=>$a['x0']<=>$b['x0']);
    $startEls = array_slice($els, 0, 3); $endEls = count($els) > 3 ? array_slice($els, -3) : $els;
    $box = function (float $x, float $y, float $w, float $h, float $d, string $fill, string $stroke, string $label): string {
        $top = "<polygon points=\"$x,$y " . ($x+$d) . "," . ($y-$d*0.55) . " " . ($x+$w+$d) . "," . ($y-$d*0.55) . " " . ($x+$w) . ",$y\" fill=\"$fill\" stroke=\"$stroke\" stroke-width=\"1\" opacity=\"0.92\"/>";
        $side = "<polygon points=\"" . ($x+$w) . ",$y " . ($x+$w+$d) . "," . ($y-$d*0.55) . " " . ($x+$w+$d) . "," . ($y+$h-$d*0.55) . " " . ($x+$w) . "," . ($y+$h) . "\" fill=\"$fill\" stroke=\"$stroke\" stroke-width=\"1\" opacity=\"0.75\"/>";
        $front = "<rect x=\"$x\" y=\"$y\" width=\"$w\" height=\"$h\" fill=\"$fill\" stroke=\"$stroke\" stroke-width=\"1\"/>";
        $t = $w > 34 ? "<text x=\"" . ($x+$w/2) . "\" y=\"" . ($y+$h/2+3.5) . "\" text-anchor=\"middle\" font-size=\"9\" fill=\"#334155\">" . h($label) . "</text>" : '';
        return $top . $side . $front . $t;
    };
    $svg = '<svg viewBox="0 0 880 340" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#f8fafc;border-radius:10px">';
    $svg .= '<text x="12" y="18" font-size="12" font-weight="700" fill="#1f2937">Primeira fiada completa (perspectiva)</text>';
    $s = min(2.0, 800 / max($L, 1)); $ox = 30 + (800 - $L*$s)/2; $oy = 62; $bh = 22; $dep = 12;
    $cx = $ox;
    foreach ($els as $el) {
        $w = max(2, ($el['x1']-$el['x0'])*$s);
        $fill = $el['kind']==='pilar' ? '#e3d7fb' : (PIECE_FILL[$el['kind']] ?? '#ddd');
        $stroke = $el['kind']==='pilar' ? '#7c3aed' : (PIECE_STROKE[$el['kind']] ?? '#999');
        $svg .= $box($cx, $oy, $w, $bh, $dep, $fill, $stroke, $el['label']);
        $cx += $w;
    }
    $detail = function (array $list, float $panelX, string $titulo) use ($box, $spec): string {
        if (!$list) return '';
        $spanX0=$list[0]['x0']; $spanX1=$list[count($list)-1]['x1']; $span=max(1,$spanX1-$spanX0);
        $s=min(3.2, 372/max($span,1)); $bx=$panelX+28+(372-$span*$s)/2; $y=210; $hh=52; $dep=26;
        $out="<rect x=\"$panelX\" y=\"150\" width=\"428\" height=\"176\" rx=\"10\" fill=\"#f2f6fa\" stroke=\"#d7e0ea\"/>";
        $out.="<text x=\"" . ($panelX+14) . "\" y=\"172\" font-size=\"12\" font-weight=\"700\" fill=\"#1f2937\">" . h($titulo) . "</text>";
        $out.="<text x=\"" . ($panelX+14) . "\" y=\"188\" font-size=\"10\" fill=\"#64748b\">" . h(implode(' · ', array_map(fn($e,$i)=>($i+1).'º '.($e['kind']==='pilar'?'Bloco pilar':$e['label']), $list, array_keys($list)))) . "</text>";
        $cx=$bx;
        foreach ($list as $el) { $w=max(3,($el['x1']-$el['x0'])*$s); $fill=$el['kind']==='pilar'?'#e3d7fb':(PIECE_FILL[$el['kind']]??'#ddd'); $stroke=$el['kind']==='pilar'?'#7c3aed':(PIECE_STROKE[$el['kind']]??'#999'); $out.=$box($cx,$y,$w,$hh,$dep,$fill,$stroke,$el['label']); $cx+=$w; }
        return $out;
    };
    $svg .= $detail($startEls, 8, 'Início da parede — 3 primeiros blocos');
    $svg .= $detail($endEls, 444, 'Fim da parede — 3 últimos blocos');
    $svg .= '</svg>';
    return $svg;
}
