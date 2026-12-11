// Construção Rápido — app.js (formulários, paredes, pilares)
async function postApi(action, data) {
  const fd = new FormData(); fd.append('action', action); fd.append('csrf', window.CSRF);
  for (const [k, v] of Object.entries(data || {})) fd.append(k, typeof v === 'object' ? JSON.stringify(v) : v);
  const r = await fetch('api.php', { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Falha na requisição.');
  return j;
}
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
function num(v) { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; }

// --- Projeto ---
const formProjeto = document.getElementById('formProjeto');
if (formProjeto) formProjeto.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('msgProjeto'); if (msg) msg.textContent = 'Salvando…';
  const fd = new FormData(formProjeto); const data = {}; fd.forEach((v, k) => data[k] = v);
  try { const j = await postApi('save_project', data); if (msg) msg.textContent = 'Projeto salvo.'; if (!data.id) location.href = 'index.php?p=painel&project_id=' + j.id; else location.reload(); }
  catch (err) { if (msg) msg.textContent = err.message; }
});
document.querySelectorAll('[data-del-project]').forEach(b => b.addEventListener('click', async () => {
  if (!confirm('Excluir este projeto e todas as paredes dele?')) return;
  try { await postApi('delete_project', { id: b.dataset.delProject }); location.reload(); } catch (e) { alert(e.message); }
}));

// --- Paredes ---
const formParede = document.getElementById('formParede');
if (formParede) {
  const pid = formParede.dataset.project;
  const listaVaos = document.getElementById('listaVaos');
  const listaMeio = document.getElementById('listaMeio');
  const listaPilares = document.getElementById('listaPilares');
  const vaoRow = (o = {}) => el(`<div class="row3"><label>Tipo<select class="input v-tipo"><option value="porta"${o.tipo === 'porta' ? ' selected' : ''}>Porta</option><option value="janela"${o.tipo === 'janela' ? ' selected' : ''}>Janela</option></select></label><label>Posição (cm)<input class="input v-pos" type="number" step="1" min="0" value="${o.posCm ?? ''}"></label><label>Largura (cm)<input class="input v-larg" type="number" step="1" min="1" value="${o.larguraCm ?? ''}"></label><label>Altura (cm)<input class="input v-alt" type="number" step="1" min="1" value="${o.alturaCm ?? ''}"></label><label>Peitoril (cm, janela)<input class="input v-pei" type="number" step="1" min="0" value="${o.peitorilCm ?? 0}"></label><button type="button" class="btn small v-del">Remover</button></div>`);
  const meioRow = (pos = '') => el(`<div class="row3"><label>Posição do encontro (cm)<input class="input m-pos" type="number" step="1" min="1" value="${pos}"></label><button type="button" class="btn small m-del">Remover</button></div>`);
  const pilarRow = (p = {}) => el(`<div class="row3"><label>Posição (cm)<input class="input p-pos" type="number" step="1" min="0" value="${p.posCm ?? ''}"></label><label>Altura<select class="input p-modo"><option value="parede"${p.alturaModo === 'parede' ? ' selected' : ''}>Altura da parede</option><option value="metros"${p.alturaModo === 'metros' ? ' selected' : ''}>Em metros</option><option value="fiadas"${p.alturaModo === 'fiadas' ? ' selected' : ''}>Em fiadas</option></select></label><label>Valor<input class="input p-val" type="number" step="0.01" value="${p.alturaValor ?? ''}" placeholder="Ex.: 2,40"></label><button type="button" class="btn small p-del">Remover</button></div>`);
  const bind = (row, cls) => row.querySelector('.' + cls).addEventListener('click', () => row.remove());
  document.getElementById('addVao').addEventListener('click', () => { const r = vaoRow({ tipo: 'porta' }); bind(r, 'v-del'); listaVaos.appendChild(r); });
  document.getElementById('addMeio').addEventListener('click', () => { const r = meioRow(); bind(r, 'm-del'); listaMeio.appendChild(r); });
  document.getElementById('addPilar').addEventListener('click', () => { const r = pilarRow({ alturaModo: 'parede' }); bind(r, 'p-del'); listaPilares.appendChild(r); });
  document.getElementById('gerarEspac').addEventListener('click', async () => {
    const msg = document.getElementById('msgParede');
    const w = collectWall();
    if (!w) return;
    try {
      const j = await postApi('pilares_espacamento', { ...wallFields(w), project_id: pid });
      if (!j.pontos.length) { msg.textContent = 'Com esse espaçamento, nenhum ponto novo entra nesta parede: já há pilar nesses pontos, ou eles caem em vãos ou encontros.'; return; }
      j.pontos.forEach(p => { const r = pilarRow(p); bind(r, 'p-del'); listaPilares.appendChild(r); });
      msg.textContent = j.pontos.length + ' ponto(s) do espaçamento adicionado(s) à lista — cada um virou um pilar manual, editável e removível.';
    } catch (e) { msg.textContent = e.message; }
  });
  function collectWall() {
    const comp = num(document.getElementById('fComp').value);
    if (!Number.isFinite(comp)) { document.getElementById('msgParede').textContent = 'Informe o comprimento da parede em metros (ex.: 4 para 4 m, não 400).'; return null; }
    return {
      nome: document.getElementById('fNome').value.trim(), comprimentoM: comp,
      alturaM: document.getElementById('fAlt').value === '' ? null : num(document.getElementById('fAlt').value),
      descontoVaosM2: num(document.getElementById('fDesc').value) || 0,
      divisa: document.getElementById('fDivisa').checked,
      inicioTipo: document.getElementById('fInicio').value, fimTipo: document.getElementById('fFim').value,
      vaos: [...listaVaos.querySelectorAll('.row3')].map(r => ({ tipo: r.querySelector('.v-tipo').value, posCm: num(r.querySelector('.v-pos').value), larguraCm: num(r.querySelector('.v-larg').value), alturaCm: num(r.querySelector('.v-alt').value), peitorilCm: num(r.querySelector('.v-pei').value) || 0 })).filter(o => Number.isFinite(o.posCm) && Number.isFinite(o.larguraCm)),
      encontrosMeio: [...listaMeio.querySelectorAll('.m-pos')].map(i => num(i.value)).filter(Number.isFinite),
      pilares: [...listaPilares.querySelectorAll('.row3')].map(r => ({ posCm: num(r.querySelector('.p-pos').value), alturaModo: r.querySelector('.p-modo').value, alturaValor: r.querySelector('.p-val').value === '' ? null : num(r.querySelector('.p-val').value) })).filter(p => Number.isFinite(p.posCm)),
      pilarModelo: document.getElementById('fPilarModelo').value,
      pilarEspacamentoM: document.getElementById('fPilarEspac').value === '' ? null : num(document.getElementById('fPilarEspac').value),
      pilarEspacAlturaModo: document.getElementById('fPilarEspacModo').value,
      pilarEspacAlturaValor: document.getElementById('fPilarEspacValor').value === '' ? null : num(document.getElementById('fPilarEspacValor').value),
    };
  }
  function wallFields(w) {
    return { nome: w.nome, comprimento_m: w.comprimentoM, altura_m: w.alturaM ?? '', desconto_vaos_m2: w.descontoVaosM2, divisa: w.divisa ? 1 : 0, inicio_tipo: w.inicioTipo, fim_tipo: w.fimTipo, vaos: w.vaos, encontros_meio: w.encontrosMeio.map(p => ({ posCm: p })), pilares: w.pilares, pilar_modelo: w.pilarModelo, pilar_espacamento_m: w.pilarEspacamentoM ?? '', pilar_espac_altura_modo: w.pilarEspacAlturaModo, pilar_espac_altura_valor: w.pilarEspacAlturaValor ?? '' };
  }
  function fillWall(w) {
    document.getElementById('fId').value = w.id || '';
    document.getElementById('tituloParede').textContent = w.id ? 'Editar parede — ' + w.nome : 'Nova parede';
    document.getElementById('fNome').value = w.nome || '';
    document.getElementById('fComp').value = w.comprimentoM ?? '';
    document.getElementById('fAlt').value = w.alturaM ?? '';
    document.getElementById('fDesc').value = w.descontoVaosM2 ?? 0;
    document.getElementById('fDivisa').checked = !!w.divisa;
    document.getElementById('fInicio').value = w.inicioTipo || 'livre';
    document.getElementById('fFim').value = w.fimTipo || 'livre';
    listaVaos.innerHTML = ''; (w.vaos || []).forEach(o => { const r = vaoRow(o); bind(r, 'v-del'); listaVaos.appendChild(r); });
    listaMeio.innerHTML = ''; (w.encontrosMeio || []).forEach(p => { const r = meioRow(p); bind(r, 'm-del'); listaMeio.appendChild(r); });
    listaPilares.innerHTML = ''; (w.pilares || []).forEach(p => { const r = pilarRow(p); bind(r, 'p-del'); listaPilares.appendChild(r); });
    document.getElementById('fPilarModelo').value = w.pilarModelo || '19x39';
    document.getElementById('fPilarEspac').value = w.pilarEspacamentoM ?? '';
    document.getElementById('fPilarEspacModo').value = w.pilarEspacAlturaModo || 'parede';
    document.getElementById('fPilarEspacValor').value = w.pilarEspacAlturaValor ?? '';
    window.scrollTo({ top: document.getElementById('formParede').offsetTop - 20, behavior: 'smooth' });
  }
  document.querySelectorAll('[data-edit-wall]').forEach(b => b.addEventListener('click', () => {
    const w = (window.WALLS_DATA || []).find(x => String(x.id) === b.dataset.editWall);
    if (w) fillWall(w);
  }));
  document.getElementById('limparParede').addEventListener('click', () => fillWall({}));
  // Edição vinda de outra página (ex.: botão "Editar parede" da Modulação):
  // ?edit_wall=<id> abre o formulário já preenchido com a parede.
  const editId = new URLSearchParams(location.search).get('edit_wall');
  if (editId) {
    const w = (window.WALLS_DATA || []).find(x => String(x.id) === editId);
    if (w) fillWall(w);
    else document.getElementById('msgParede').textContent = 'Parede não encontrada para edição.';
  }
  formParede.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('msgParede'); msg.textContent = 'Salvando…';
    const w = collectWall(); if (!w) return;
    try {
      const j = await postApi('save_wall', { ...wallFields(w), id: document.getElementById('fId').value, project_id: pid });
      msg.textContent = 'Parede salva.'; location.reload();
    } catch (err) { msg.textContent = err.message; }
  });
  document.querySelectorAll('[data-del-wall]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Excluir esta parede?')) return;
    try { await postApi('delete_wall', { id: b.dataset.delWall, project_id: b.dataset.project }); location.reload(); } catch (e) { alert(e.message); }
  }));
}
