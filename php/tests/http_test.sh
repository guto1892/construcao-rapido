#!/bin/bash
# Suíte HTTP: sobe o servidor embutido do PHP numa cópia temporária e testa
# registro, login, projeto, parede, modulação e layout 3D. Uso: bash tests/http_test.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"; cp -r "$ROOT" "$TMP/app"; cd "$TMP/app" || exit 1
rm -rf data/app.db
php -S 127.0.0.1:8471 -t "$TMP/app" >/tmp/http_test_server.log 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null; rm -rf "$TMP"' EXIT
sleep 1
JAR="$TMP/jar.txt"; PASS=0; FAIL=0
check() { if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "PASS $1"; else FAIL=$((FAIL+1)); echo "FAIL $1 — esperado [$3], obteve [$2]"; fi; }
B=http://127.0.0.1:8471
# home sem login -> redireciona para login
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$B/index.php")
check "home sem login redireciona (302)" "$CODE" "302"
# registro (primeiro usuário vira admin)
CSRF=$(curl -s -c "$JAR" "$B/index.php?p=register" | grep -o 'name="csrf" value="[^"]*"' | head -1 | sed 's/.*value="//;s/"//')
curl -s -b "$JAR" -c "$JAR" -o /dev/null -w '%{http_code}' -d "csrf=$CSRF&username=teste&password=teste123" "$B/index.php?p=register" >/tmp/reg_code.txt
check "registro retorna 302" "$(cat /tmp/reg_code.txt)" "302"
# criar projeto via API (precisa CSRF da sessão)
CSRF2=$(curl -s -b "$JAR" "$B/index.php" | grep -o 'window.CSRF = "[^"]*"' | sed 's/.*= "//;s/"//')
PROJ=$(curl -s -b "$JAR" -d "action=save_project&csrf=$CSRF2&name=Casa%20Teste&family=39&line=14&wall_height=2.8&waste=5" "$B/api.php")
echo "save_project: $PROJ"
PID=$(echo "$PROJ" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
check "projeto criado (id numérico)" "$([ -n "$PID" ] && echo ok || echo vazio)" "ok"
# criar parede 4 m x 2,80 m via API
WALL=$(curl -s -b "$JAR" -d "action=save_wall&csrf=$CSRF2&project_id=$PID&nome=Parede%20teste&comprimento_m=4&altura_m=&desconto_vaos_m2=0&inicio_tipo=livre&fim_tipo=livre&vaos=[]&encontros_meio=[]&pilares=[]&pilar_modelo=19x39" "$B/api.php")
echo "save_wall: $WALL"
WID=$(echo "$WALL" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
check "parede criada" "$([ -n "$WID" ] && echo ok || echo vazio)" "ok"
# parede inválida (comprimento em cm) recusada com mensagem em português
BAD=$(curl -s -b "$JAR" -d "action=save_wall&csrf=$CSRF2&project_id=$PID&nome=Ruim&comprimento_m=400&vaos=[]&encontros_meio=[]&pilares=[]" "$B/api.php")
echo "save_wall inválida: $BAD"
check "parede 400 cm recusada" "$(echo "$BAD" | grep -c 'metros')" "1"
# modulação via API
MOD=$(curl -s -b "$JAR" "$B/api.php?action=modulate&project_id=$PID")
echo "modulate: $(echo "$MOD" | head -c 400)"
check "modulate B39=88" "$(echo "$MOD" | grep -o '"inteiro":88' | head -1)" '"inteiro":88'
check "modulate canaleta=30" "$(echo "$MOD" | grep -o '"canaleta":30' | head -1)" '"canaleta":30'
check "modulate blocosComPerda=116" "$(echo "$MOD" | grep -o '"blocosComPerda":116' | head -1)" '"blocosComPerda":116'
# --- Edição de parede ---
# parede com vão, encontro no meio e pilar manual, para testar preservação
WALLE=$(curl -s -b "$JAR" -d "action=save_wall&csrf=$CSRF2&project_id=$PID&nome=Parede%20editavel&comprimento_m=4&altura_m=&desconto_vaos_m2=0&inicio_tipo=livre&fim_tipo=T&vaos=[{\"tipo\":\"porta\",\"posCm\":100,\"larguraCm\":80,\"alturaCm\":210,\"peitorilCm\":0}]&encontros_meio=[{\"posCm\":200}]&pilares=[{\"posCm\":300,\"alturaModo\":\"parede\",\"alturaValor\":null}]&pilar_modelo=19x39" "$B/api.php")
echo "save_wall editável: $WALLE"
WIDE=$(echo "$WALLE" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
check "parede editável criada" "$([ -n "$WIDE" ] && echo ok || echo vazio)" "ok"
# editar: comprimento 4 -> 5 m, encontro 200 -> 250 cm, pilar passa a 2,40 m, fim vira livre
EDIT=$(curl -s -b "$JAR" -d "action=save_wall&csrf=$CSRF2&project_id=$PID&id=$WIDE&nome=Parede%20editada&comprimento_m=5&altura_m=&desconto_vaos_m2=0&inicio_tipo=livre&fim_tipo=livre&vaos=[{\"tipo\":\"porta\",\"posCm\":100,\"larguraCm\":80,\"alturaCm\":210,\"peitorilCm\":0}]&encontros_meio=[{\"posCm\":250}]&pilares=[{\"posCm\":300,\"alturaModo\":\"metros\",\"alturaValor\":2.4}]&pilar_modelo=19x39" "$B/api.php")
echo "save_wall editar: $EDIT"
check "editar retorna o mesmo id" "$(echo "$EDIT" | grep -o "\"id\":$WIDE" | head -1)" "\"id\":$WIDE"
WALLS2=$(curl -s -b "$JAR" "$B/api.php?action=list_walls&project_id=$PID")
check "edição mudou o comprimento para 5 m" "$(echo "$WALLS2" | grep -o '\"comprimentoM\":5' | head -1)" '"comprimentoM":5'
check "edição mudou o encontro para 250 cm" "$(echo "$WALLS2" | grep -o '\"encontrosMeio\":\[250' | head -1)" '"encontrosMeio":[250'
check "edição mudou a altura do pilar para 2,40 m" "$(echo "$WALLS2" | grep -o '\"alturaModo\":\"metros\"' | head -1)" '"alturaModo":"metros"'
check "edição preservou a porta (vão aos 100 cm)" "$(echo "$WALLS2" | grep -o '\"posCm\":100' | head -1)" '"posCm":100'
check "edição preservou o pilar aos 300 cm" "$(echo "$WALLS2" | grep -o '\"posCm\":300' | head -1)" '"posCm":300'
MOD2=$(curl -s -b "$JAR" "$B/api.php?action=modulate&project_id=$PID")
BP2=$(echo "$MOD2" | grep -o '"blocosComPerda":[0-9]*' | head -1)
if [ "$BP2" != '"blocosComPerda":116' ]; then PASS=$((PASS+1)); echo "PASS edição muda as contagens ($BP2)"; else FAIL=$((FAIL+1)); echo "FAIL edição muda as contagens — continuou $BP2"; fi
# editar parede inexistente -> 404
EDIT404=$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR" -d "action=save_wall&csrf=$CSRF2&project_id=$PID&id=99999&nome=X&comprimento_m=4&vaos=[]&encontros_meio=[]&pilares=[]" "$B/api.php")
check "editar parede inexistente (404)" "$EDIT404" "404"
# botão Editar na Modulação e suporte a ?edit_wall no JS
HTMLM=$(curl -s -b "$JAR" "$B/index.php?p=modulacao&project_id=$PID")
check "Modulação tem botão Editar parede" "$(echo "$HTMLM" | grep -c 'Editar parede')" "1"
check "Modulação aponta para ?edit_wall=" "$(echo "$HTMLM" | grep -c 'edit_wall=')" "1"
check "app.js trata ?edit_wall" "$(curl -s -b "$JAR" "$B/assets/app.js" | grep -c "get('edit_wall')")" "1"
# páginas carregam
for pg in "painel" "modulacao" "catalogo" "relatorio" "construcao3d"; do
  CODE=$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' "$B/index.php?p=$pg&project_id=$PID")
  check "página $pg (200)" "$CODE" "200"
done
HTML=$(curl -s -b "$JAR" "$B/index.php?p=relatorio&project_id=$PID")
check "relatório tem Primeira fiada em 3D" "$(echo "$HTML" | grep -c 'Primeira fiada em 3D')" "1"
HTML3=$(curl -s -b "$JAR" "$B/index.php?p=construcao3d&project_id=$PID")
check "3D tem Mover paredes" "$(echo "$HTML3" | grep -c 'Mover paredes')" "1"
check "sem aba/botão de scanner" "$(curl -s -b "$JAR" "$B/index.php?p=painel&project_id=$PID" | grep -c "Escanear planta")" "0"
# layout 3D: duas paredes em L -> save_layout aplica união
WALL2=$(curl -s -b "$JAR" -d "action=save_wall&csrf=$CSRF2&project_id=$PID&nome=Parede%20B&comprimento_m=3&vaos=[]&encontros_meio=[]&pilares=[]" "$B/api.php")
WID2=$(echo "$WALL2" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
LAY=$(curl -s -b "$JAR" -d "action=save_layout&csrf=$CSRF2&project_id=$PID&updates=[{\"wallId\":$WID,\"px\":0,\"pz\":0,\"angle\":0,\"geom\":{\"x1\":0.005,\"y1\":0.005,\"x2\":0.045,\"y2\":0.005}},{\"wallId\":$WID2,\"px\":4,\"pz\":0,\"angle\":1.5707963,\"geom\":{\"x1\":0.045,\"y1\":0.005,\"x2\":0.045,\"y2\":0.035}}]" "$B/api.php")
echo "save_layout: $LAY"
check "save_layout detecta união L" "$(echo "$LAY" | grep -c 'União em L')" "1"
WALLS=$(curl -s -b "$JAR" "$B/api.php?action=list_walls&project_id=$PID")
check "união L aplicada no encontro (startConn/fim L)" "$(echo "$WALLS" | grep -c '\"L\"')" "1"
# isolamento: outro usuário não vê o projeto
JAR2="$TMP/jar2.txt"
curl -s -c "$JAR2" "$B/index.php?p=login" >/dev/null
CSRF3=$(curl -s -c "$JAR2" "$B/index.php?p=register" | grep -o 'name="csrf" value="[^"]*"' | head -1 | sed 's/.*value="//;s/"//')
curl -s -b "$JAR2" -c "$JAR2" -d "csrf=$CSRF3&username=outro&password=outro123" "$B/index.php?p=register" >/dev/null
CODE2=$(curl -s -b "$JAR2" -o /dev/null -w '%{http_code}' "$B/api.php?action=modulate&project_id=$PID")
check "outro usuário não acessa o projeto (404)" "$CODE2" "404"
# outro usuário não pode editar parede alheia (projeto não é dele -> 404)
CSRF4=$(curl -s -b "$JAR2" "$B/index.php" | grep -o 'window.CSRF = "[^"]*"' | sed 's/.*= "//;s/"//')
EDITX=$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR2" -d "action=save_wall&csrf=$CSRF4&project_id=$PID&id=$WID&nome=Invasao&comprimento_m=4&vaos=[]&encontros_meio=[]&pilares=[]" "$B/api.php")
check "outro usuário não edita parede alheia (404)" "$EDITX" "404"
echo; echo "$PASS passaram, $FAIL falharam."
[ "$FAIL" -gt 0 ] && exit 1 || exit 0
