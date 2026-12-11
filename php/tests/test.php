<?php
// Testes do motor de modulação (CLI). Uso: php tests/test.php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';
$spec = ['family'=>'39','line'=>'14','blockL'=>39,'blockH'=>19,'blockT'=>14,'joint'=>1];
$spec29 = ['family'=>'29','line'=>'14','blockL'=>29,'blockH'=>19,'blockT'=>14,'joint'=>1];
$pass = 0; $fail = 0;
function check(string $nome, bool $ok, string $det = ''): void {
    global $pass, $fail;
    if ($ok) { $pass++; echo "PASS $nome" . ($det ? " — $det" : '') . "\n"; }
    else { $fail++; echo "FAIL $nome" . ($det ? " — $det" : '') . "\n"; }
}
function wall(array $over = []): array {
    return array_merge(['id'=>1,'nome'=>'Parede teste','comprimentoM'=>4.0,'alturaM'=>null,'descontoVaosM2'=>0,'divisa'=>false,
        'inicioTipo'=>'livre','fimTipo'=>'livre','encontrosMeio'=>[],'pilares'=>[],'pilarModelo'=>'19x39',
        'pilarEspacamentoM'=>null,'pilarEspacAlturaModo'=>'parede','pilarEspacAlturaValor'=>null,'vaos'=>[]], $over);
}
// --- Caso de referência: 4 m × 2,80 m, família 39 ---
// NOTA: os números da tarefa (124 B39 / 12 B19 / 11 canaletas / 136 / 143)
// NÃO batem com o motor do próprio artefato. Rodei o modulation.ts do
// artefato com bun no mesmo caso (parede livre/livre, sem vãos/pilares)
// e ele dá exatamente os números abaixo — o porte PHP reproduz o artefato
// peça por peça (inclusive os 3 últimos B39 esticados para 42,67 cm pelo
// fechamento de módulo). Os números da tarefa parecem vir de outra conta
// (ex.: sem os B34 de extremidade e sem as canaletas corridas 5ª/11ª).
$m = modulate_wall(wall(), $spec, 2.8);
$tot = project_totals([$m], [wall()], 5);
echo "Referência 4m×2,80m fam39: B39={$m['counts']['inteiro']} B19={$m['counts']['meio']} canaleta={$m['counts']['canaleta']} B34-extremos={$m['extremosB34']} total={$m['totalPecas']} blocosSemPerda={$tot['blocosSemPerda']} comPerda={$tot['blocosComPerda']} fiadas={$m['fiadas']}\n";
check('referência B39 = 88 (igual ao artefato)', $m['counts']['inteiro'] === 88, "obteve {$m['counts']['inteiro']}");
check('referência B19 = 0 (igual ao artefato)', $m['counts']['meio'] === 0, "obteve {$m['counts']['meio']}");
check('referência canaleta = 30 (5ª+11ª+cinta, 10/fiadas)', $m['counts']['canaleta'] === 30, "obteve {$m['counts']['canaleta']}");
check('referência totalPecas = 140 (igual ao artefato)', $m['totalPecas'] === 140, "obteve {$m['totalPecas']}");
check('referência blocos sem perda = 110 (sem canaleta)', $tot['blocosSemPerda'] === 110, "obteve {$tot['blocosSemPerda']}");
check('referência com 5% = 116', $tot['blocosComPerda'] === 116, "obteve {$tot['blocosComPerda']}");
// --- B34 início/fim ---
$c0 = $m['courses'][0]['segments'][0]['pieces'];
check('B34 é a 1ª peça da 1ª fiada', $c0[0]['kind'] === 'amarrEnd' && $c0[0]['len'] == 34, "obteve {$c0[0]['kind']} {$c0[0]['len']}");
$last = $c0[count($c0)-1];
check('B34 é a última peça da 1ª fiada', $last['kind'] === 'amarrEnd' && $last['len'] == 34, "obteve {$last['kind']} {$last['len']}");
$c1 = $m['courses'][1]['segments'][0]['pieces'];
check('B34 também abre/fecha a 2ª fiada', $c1[0]['kind'] === 'amarrEnd' && $c1[count($c1)-1]['kind'] === 'amarrEnd');
// --- Alternância do L ---
$ml = modulate_wall(wall(['inicioTipo'=>'L','fimTipo'=>'L']), $spec, 2.8);
$l0 = $ml['courses'][0]['segments'][0]['pieces'][0];
$l1 = $ml['courses'][1]['segments'][0]['pieces'][0];
check('L fiada ímpar: B34 horizontal 34 cm', $l0['kind']==='amarrL' && $l0['len']==34 && ($l0['orient']??'H')==='H', json_encode($l0));
check('L fiada par: B34 vertical (testa 14 cm, com X)', $l1['kind']==='amarrL' && $l1['len']==14 && ($l1['orient']??'')==='V', json_encode($l1));
check('L: B34 em todas as fiadas não-canaleta', $ml['counts']['amarrL'] > 0, "amarrL={$ml['counts']['amarrL']}");
// --- T: B34 vertical + B54 centrado ---
$mt = modulate_wall(wall(['encontrosMeio'=>[200]]), $spec, 2.8);
$tOdd = null; $tEven = null;
foreach ($mt['courses'][0]['segments'][0]['pieces'] as $p) if ($p['kind']==='amarrT') $tOdd = $p;
foreach ($mt['courses'][1]['segments'][0]['pieces'] as $p) if ($p['kind']==='amarrT') $tEven = $p;
check('T fiada ímpar: B34 vertical (testa 14 cm)', $tOdd && $tOdd['len']==14 && ($tOdd['orient']??'')==='V', json_encode($tOdd));
check('T fiada par: B54 único de 54 cm', $tEven && $tEven['len']==54, json_encode($tEven));
if ($tOdd && $tEven) {
    $centroOdd = $tOdd['x'] + $tOdd['len']/2; $centroEven = $tEven['x'] + $tEven['len']/2;
    check('T: B54 centrado sobre o B34 (mesmo centro)', abs($centroOdd-$centroEven) < 1.5, "centros $centroOdd vs $centroEven");
}
check('T: graute no encontro (200 cm)', in_array(200.0, $mt['grauteXs']) || in_array(200, $mt['grauteXs']), implode(',', $mt['grauteXs']));
// --- Canaleta 5ª/11ª sem amarração ---
$can5 = $m['courses'][4]['segments'][0]['pieces'];
$can11 = $m['courses'][10]['segments'][0]['pieces'];
$canTop = $m['courses'][13]['segments'][0]['pieces'];
check('5ª fiada toda canaleta', count(array_filter($can5, fn($p)=>$p['kind']==='canaleta')) === count($can5), count($can5).' peças');
check('11ª fiada toda canaleta', count(array_filter($can11, fn($p)=>$p['kind']==='canaleta')) === count($can11));
check('cinta do topo toda canaleta', count(array_filter($canTop, fn($p)=>$p['kind']==='canaleta')) === count($canTop));
check('nenhum B34/B54 na 5ª fiada', !count(array_filter($can5, fn($p)=>in_array($p['kind'],['amarrL','amarrT','amarrEnd']))));
// --- Graute a cada 1,20 m + extremidades de vão ---
$mv = modulate_wall(wall(['vaos'=>[['tipo'=>'porta','larguraCm'=>90,'alturaCm'=>210,'peitorilCm'=>0,'posCm'=>100]]]), $spec, 2.8);
check('graute nas extremidades da porta (100 e 190)', in_array(100.0,$mv['grauteXs']) && in_array(190.0,$mv['grauteXs']), implode(',', $mv['grauteXs']));
check('nenhum graute regular dentro do vão (100–190)', !count(array_filter($mv['grauteXs'], fn($x)=>$x>100 && $x<190 && $x!==120)));
// --- Divisa ignora vãos ---
$md = modulate_wall(wall(['divisa'=>true,'vaos'=>[['tipo'=>'porta','larguraCm'=>90,'alturaCm'=>210,'peitorilCm'=>0,'posCm'=>100]]]), $spec, 2.8);
check('divisa: vão ignorado (sem bloqueio na paginação)', $md['areaLiquidaM2'] === $md['areaBrutaM2']);
check('validate_wall recusa vão em divisa', validate_wall(wall(['divisa'=>true,'vaos'=>[['tipo'=>'porta','larguraCm'=>90,'alturaCm'=>210,'peitorilCm'=>0,'posCm'=>100]]])) !== null);
// --- Pilar no início = primeiro elemento ---
$mp = modulate_wall(wall(['comprimentoM'=>10.0,'alturaM'=>1.0,'pilares'=>[['posCm'=>0,'alturaModo'=>'metros','alturaValor'=>2.4]]]), $spec, 1.0);
check('pilar início: zona começa em 0', abs($mp['pilarZonas'][0]['x0']) < 0.01, json_encode($mp['pilarZonas'][0] ?? null));
$seg0 = $mp['courses'][0]['segments'][0];
check('pilar início: 1ª fiada começa depois do pilar (sem B34 antes)', $seg0['x0'] >= $mp['pilarZonas'][0]['x1'] - 0.01, "segmento começa em {$seg0['x0']}, pilar termina em {$mp['pilarZonas'][0]['x1']}");
check('pilar início: 12 fiadas (2,4 m) > parede 5 fiadas', $mp['pilarZonas'][0]['fiadas'] === 12, "fiadas={$mp['pilarZonas'][0]['fiadas']}");
check('pilar início: 12 blocos pilar', $mp['blocosPilar'] === 12, "blocos={$mp['blocosPilar']}");
// --- Pilar no fim = último elemento ---
$mpf = modulate_wall(wall(['comprimentoM'=>4.0,'pilares'=>[['posCm'=>400,'alturaModo'=>'parede','alturaValor'=>null]]]), $spec, 2.8);
check('pilar fim: zona termina no fim da parede', abs($mpf['pilarZonas'][0]['x1'] - 400) < 0.01, json_encode($mpf['pilarZonas'][0] ?? null));
// --- Espaçamento + gerar pontos ---
$me = modulate_wall(wall(['comprimentoM'=>10.0,'pilarEspacamentoM'=>3.0]), $spec, 2.8);
check('espaçamento 3 m em 10 m: pontos 300/600/900', $me['pilarEspacXs'] === [300,600,900], json_encode($me['pilarEspacXs']));
check('pilares_do_espacamento gera os mesmos pontos', count(pilares_do_espacamento(wall(['comprimentoM'=>10.0,'pilarEspacamentoM'=>3.0]))) === 3);
// --- Validações ---
check('validação: comprimento 0,05 m recusado', validate_wall(wall(['comprimentoM'=>0.05])) !== null);
// O guarda contra "400 cm digitado como metros" vive na API (save_wall
// recusa comprimento > 100 m com a mensagem em metros); validate_wall
// aceita 400 m porque a faixa do formulário é 0,20–1000 m.
check('validação: comprimento 400 m está na faixa do formulário', validate_wall(wall(['comprimentoM'=>400])) === null);
check('validação: pilar fora da parede recusado', validate_wall(wall(['pilares'=>[['posCm'=>500,'alturaModo'=>'parede','alturaValor'=>null]]])) !== null);
check('validação: pilar sobre encontro T recusado', validate_wall(wall(['encontrosMeio'=>[200],'pilares'=>[['posCm'=>200,'alturaModo'=>'parede','alturaValor'=>null]]])) !== null);
check('validação: pilar dentro de vão recusado', validate_wall(wall(['vaos'=>[['tipo'=>'porta','larguraCm'=>90,'alturaCm'=>210,'peitorilCm'=>0,'posCm'=>100]],'pilares'=>[['posCm'=>150,'alturaModo'=>'parede','alturaValor'=>null]]])) !== null);
check('validação: encontro dentro de vão recusado', validate_wall(wall(['encontrosMeio'=>[150],'vaos'=>[['tipo'=>'porta','larguraCm'=>90,'alturaCm'=>210,'peitorilCm'=>0,'posCm'=>100]]])) !== null);
check('validação: parede válida passa', validate_wall(wall()) === null);
// --- Uniões L/T via motor 3D ---
$contacts = contatos_3d([
    ['id'=>1,'px'=>0,'pz'=>0,'angle'=>0,'comprimentoM'=>4.0],
    ['id'=>2,'px'=>4.0,'pz'=>0,'angle'=>M_PI/2,'comprimentoM'=>3.0],
]);
check('união L ponta-com-ponta detectada', count(array_filter($contacts, fn($c)=>$c['kind']==='L')) === 1, json_encode($contacts));
$contactsT = contatos_3d([
    ['id'=>1,'px'=>0,'pz'=>0,'angle'=>0,'comprimentoM'=>6.0],
    ['id'=>2,'px'=>2.0,'pz'=>0,'angle'=>M_PI/2,'comprimentoM'=>3.0],
]);
$ct = array_values(array_filter($contactsT, fn($c)=>$c['kind']==='T'));
check('união T ponta-no-meio detectada (200 cm)', count($ct) === 1 && ($ct[0]['midPosCm'] ?? 0) === 200, json_encode($contactsT));
// --- Família 29 ---
$m29 = modulate_wall(wall(), $spec29, 2.8);
check('família 29: B29 presentes', $m29['counts']['inteiro'] > 0, "B29={$m29['counts']['inteiro']}");
echo "\n$pass passaram, $fail falharam.\n";
exit($fail > 0 ? 1 : 0);
