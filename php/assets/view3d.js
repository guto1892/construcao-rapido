// Construção Rápido — Construção 3D (Three.js via CDN)
(function () {
  const container = document.getElementById('view3d');
  if (!container || typeof THREE === 'undefined') { const m = document.getElementById('msg3d'); if (m) m.textContent = 'O 3D precisa do Three.js via CDN (internet no navegador).'; return; }
  const data = window.DATA3D || []; const spec = window.SPEC3D || { blockT: 14, blockH: 19 };
  const FILL = { inteiro: 0xbfe6f5, meio: 0xc9ecd4, amarrL: 0xf6c1c1, amarrT: 0xf2a3a3, amarrEnd: 0xf6c1c1, canaleta: 0xf7df9e, compensador: 0xffd9b0 };
  const CW = 1000, CH = 750, perMeter = 100;
  // Posicionamento (porte de placeWalls): paredes com geometria salva usam-na;
  // as demais ficam enfileiradas abaixo, e tudo é recentrado na origem.
  const placed = data.map(d => ({ d, px: 0, pz: 0, angle: 0 }));
  let maxZ = 0, minX = 0, hasGeom = false;
  placed.forEach(p => {
    const g = p.d.geom;
    if (g && g.x1 != null) {
      hasGeom = true;
      const p1 = { x: g.x1 * CW, y: g.y1 * CH }, p2 = { x: g.x2 * CW, y: g.y2 * CH };
      p.px = p1.x / perMeter; p.pz = p1.y / perMeter; p.angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      maxZ = Math.max(maxZ, p.pz, p.pz + Math.sin(p.angle) * p.d.wall.comprimentoM); minX = Math.min(minX, p.px);
    }
  });
  let cursorX = minX; const rowZ = hasGeom ? maxZ + 2.5 : 0;
  placed.forEach(p => { if (p.d.geom && p.d.geom.x1 != null) return; p.px = cursorX; p.pz = rowZ; p.angle = 0; cursorX += p.d.wall.comprimentoM + 1.5; });
  let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
  placed.forEach(p => { const ex = p.px + Math.cos(p.angle) * p.d.wall.comprimentoM, ez = p.pz + Math.sin(p.angle) * p.d.wall.comprimentoM; bx0 = Math.min(bx0, p.px, ex); bx1 = Math.max(bx1, p.px, ex); bz0 = Math.min(bz0, p.pz, ez); bz1 = Math.max(bz1, p.pz, ez); });
  const cx = placed.length ? (bx0 + bx1) / 2 : 0, cz = placed.length ? (bz0 + bz1) / 2 : 0;
  placed.forEach(p => { p.px -= cx; p.pz -= cz; });
  const meta = { perMeter, cx, cz, CW, CH };

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1626);
  const camera = new THREE.PerspectiveCamera(50, container.clientWidth / 560, 0.1, 500);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(container.clientWidth, 560); container.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(8, 14, 6); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x1e293b })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const grid = new THREE.GridHelper(40, 40, 0x334155, 0x1e293b); scene.add(grid);

  const groups = new Map(); let selected = null;
  function endsOf(p) { return [{ x: p.px, z: p.pz }, { x: p.px + Math.cos(p.angle) * p.d.wall.comprimentoM, z: p.pz + Math.sin(p.angle) * p.d.wall.comprimentoM }]; }
  function projectOnWall(pt, p) { const [a, b] = endsOf(p); const dx = b.x - a.x, dz = b.z - a.z; const len2 = dx * dx + dz * dz || 1; const tRaw = ((pt.x - a.x) * dx + (pt.z - a.z) * dz) / len2; const t = Math.min(1, Math.max(0, tRaw)); return { t, dist: Math.hypot(pt.x - (a.x + dx * t), pt.z - (a.z + dz * t)), x: a.x + dx * t, z: a.z + dz * t }; }
  function buildWall(p) {
    const g = new THREE.Group(); const wall = p.d.wall, mod = p.d.mod; const T = spec.blockT / 100, CP = (spec.blockH + 1) / 100;
    mod.courses.forEach(course => {
      const y = course.index * CP;
      course.segments.forEach(seg => seg.pieces.forEach(pc => {
        const lenM = (pc.orient === 'V' ? spec.blockT : pc.len) / 100;
        const xMid = (pc.orient === 'V' ? pc.x + pc.len / 2 : pc.x + pc.len / 2) / 100;
        const box = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.02, lenM), CP * 0.95, T), new THREE.MeshStandardMaterial({ color: FILL[pc.kind] || 0xdddddd }));
        box.position.set(xMid, y + CP / 2, 0); box.userData.wallIdx = placed.indexOf(p); g.add(box);
      }));
    });
    // Pilares: coluna violeta por fiada da coluna (pode passar da parede)
    (mod.pilarZonas || []).forEach(z => {
      const wM = (z.x1 - z.x0) / 100;
      for (let f = 0; f < z.fiadas; f++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(wM, CP * 0.95, T + 0.02), new THREE.MeshStandardMaterial({ color: 0x7c3aed }));
        box.position.set(((z.x0 + z.x1) / 2) / 100, f * CP + CP / 2, 0); g.add(box);
      }
    });
    // Graute: marcadores laranja no topo da parede
    (mod.grauteXs || []).forEach(gx => {
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
      dot.position.set(gx / 100, mod.fiadas * CP + 0.03, 0); g.add(dot);
    });
    g.position.set(p.px, 0, p.pz); g.rotation.y = -p.angle;
    g.userData.wallId = p.d.id; g.userData.wallIdx = placed.indexOf(p);
    scene.add(g); groups.set(p.d.id, g);
    return g;
  }
  placed.forEach(buildWall);
  function syncGroup(p) { const g = groups.get(p.d.id); if (g) { g.position.set(p.px, 0, p.pz); g.rotation.y = -p.angle; } }

  // Contatos L/T (eps 0,35 m)
  function pairContacts(i, j, eps) {
    const A = placed[i], B = placed[j]; const ea = endsOf(A), eb = endsOf(B); const out = []; const lDone = new Set();
    for (let ai = 0; ai < 2; ai++) for (let bj = 0; bj < 2; bj++) if (Math.hypot(ea[ai].x - eb[bj].x, ea[ai].z - eb[bj].z) <= eps) { out.push({ kind: 'L', aEnd: ai, bEnd: bj, i, j }); lDone.add(ai + '-' + bj); }
    for (let ai = 0; ai < 2; ai++) { if (lDone.has(ai + '-0') || lDone.has(ai + '-1')) continue; const pr = projectOnWall(ea[ai], B); if (pr.dist <= eps && pr.t > 0.02 && pr.t < 0.98) { const pos = Math.round(pr.t * B.d.wall.comprimentoM * 100); if (pos > 20 && pos < B.d.wall.comprimentoM * 100 - 20) out.push({ kind: 'T', endWall: i, end: ai, midWall: j, midPosCm: pos }); } }
    for (let bj = 0; bj < 2; bj++) { if (lDone.has('0-' + bj) || lDone.has('1-' + bj)) continue; const pr = projectOnWall(eb[bj], A); if (pr.dist <= eps && pr.t > 0.02 && pr.t < 0.98) { const pos = Math.round(pr.t * A.d.wall.comprimentoM * 100); if (pos > 20 && pos < A.d.wall.comprimentoM * 100 - 20) out.push({ kind: 'T', endWall: j, end: bj, midWall: i, midPosCm: pos }); } }
    return out;
  }
  function allContacts(eps) { const m = new Map(); for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) pairContacts(i, j, eps).forEach(c => { const key = c.kind === 'L' ? `L:${placed[i].d.id}:${c.aEnd}:${placed[j].d.id}:${c.bEnd}` : `T:${placed[c.endWall].d.id}:${c.end}:${placed[c.midWall].d.id}:${c.midPosCm}`; m.set(key, { ...c, i, j }); }); return m; }
  function listUnioes() {
    const box = document.getElementById('listaUnioes'); if (!box) return;
    const cs = [...allContacts(0.35).values()];
    box.innerHTML = cs.length ? '<h3>Uniões registradas</h3><ul>' + cs.map(c => '<li><strong>União em ' + c.kind + '</strong> — ' + (c.kind === 'L' ? placed[c.i].d.wall.nome + ' + ' + placed[c.j].d.wall.nome : placed[c.endWall].d.wall.nome + ' encontra ' + placed[c.midWall].d.wall.nome + ' aos ' + c.midPosCm + ' cm') + '</li>').join('') + '</ul>' : '<p class="muted">Sem uniões por enquanto — ligue “Mover paredes” e arraste cada uma para o lugar dela.</p>';
  }
  listUnioes();
  function findSnap(idx, nx, nz) {
    const p = { ...placed[idx], px: nx, pz: nz }; const eps = 0.35; const ea = endsOf(p);
    for (let j = 0; j < placed.length; j++) {
      if (j === idx) continue; const eb = endsOf(placed[j]);
      for (let ai = 0; ai < 2; ai++) for (let bj = 0; bj < 2; bj++) if (Math.hypot(ea[ai].x - eb[bj].x, ea[ai].z - eb[bj].z) <= eps) return { dx: eb[bj].x - ea[ai].x, dz: eb[bj].z - ea[ai].z, label: 'União em L com ' + placed[j].d.wall.nome, targetId: placed[j].d.id };
      for (let ai2 = 0; ai2 < 2; ai2++) { const pr = projectOnWall(ea[ai2], placed[j]); if (pr.dist <= eps && pr.t > 0.02 && pr.t < 0.98) return { dx: pr.x - ea[ai2].x, dz: pr.z - ea[ai2].z, label: 'União em T com ' + placed[j].d.wall.nome, targetId: placed[j].d.id }; }
    }
    return null;
  }

  // Câmara: órbita simples (arrastar com botão esquerdo fora do modo mover; scroll = zoom)
  let camAngle = 0.8, camDist = 14, camH = 9, auto = false, moveMode = false;
  function applyCam(view) {
    if (view === 'cima') { camera.position.set(0, 22, 0.01); }
    else if (view === 'frente') { camera.position.set(0, 2.5, 14); }
    else { camera.position.set(Math.sin(camAngle) * camDist, camH, Math.cos(camAngle) * camDist); }
    camera.lookAt(0, 1, 0);
  }
  applyCam('geral');
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let drag = null, orbiting = false, lastX = 0, lastY = 0;
  function groundPoint(e) { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera); const pt = new THREE.Vector3(); return ray.ray.intersectPlane(groundPlane, pt) ? pt : null; }
  function pickWall(e) { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera); const hits = ray.intersectObjects([...groups.values()], true); if (!hits.length) return null; let o = hits[0].object; while (o && o.userData.wallIdx == null) o = o.parent; return o ? o.userData.wallIdx : null; }
  renderer.domElement.addEventListener('pointerdown', e => {
    if (moveMode) { const idx = pickWall(e); if (idx != null) { selected = idx; const pt = groundPoint(e); if (pt) drag = { idx, offX: placed[idx].px - pt.x, offZ: placed[idx].pz - pt.z, moved: false }; } }
    else { orbiting = true; lastX = e.clientX; lastY = e.clientY; }
  });
  renderer.domElement.addEventListener('pointermove', e => {
    if (drag) {
      const pt = groundPoint(e); if (!pt) return;
      const nx = pt.x + drag.offX, nz = pt.z + drag.offZ;
      const snap = findSnap(drag.idx, nx, nz);
      const fx = nx + (snap ? snap.dx : 0), fz = nz + (snap ? snap.dz : 0);
      if (Math.abs(fx - placed[drag.idx].px) > 0.001 || Math.abs(fz - placed[drag.idx].pz) > 0.001) drag.moved = true;
      placed[drag.idx].px = fx; placed[drag.idx].pz = fz; syncGroup(placed[drag.idx]);
      document.getElementById('snapLabel').textContent = snap ? 'Soltar para unir: ' + snap.label : '';
    } else if (orbiting) { camAngle -= (e.clientX - lastX) * 0.005; camH = Math.max(2, Math.min(25, camH + (e.clientY - lastY) * 0.03)); lastX = e.clientX; lastY = e.clientY; applyCam('geral'); }
  });
  window.addEventListener('pointerup', () => { if (drag) { drag = null; document.getElementById('snapLabel').textContent = ''; listUnioes(); } orbiting = false; });
  renderer.domElement.addEventListener('wheel', e => { e.preventDefault(); camDist = Math.max(4, Math.min(40, camDist + e.deltaY * 0.01)); applyCam('geral'); }, { passive: false });

  document.getElementById('btnMove').addEventListener('click', e => { moveMode = !moveMode; e.target.textContent = moveMode ? 'Mover paredes: ligado' : 'Mover paredes: desligado'; });
  document.getElementById('btnAuto').addEventListener('click', e => { auto = !auto; e.target.textContent = auto ? 'Giro automático: ligado' : 'Giro automático: desligado'; });
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => applyCam(b.dataset.view)));
  document.querySelectorAll('[data-rot]').forEach(b => b.addEventListener('click', () => {
    if (selected == null) { document.getElementById('msg3d').textContent = 'Selecione uma parede primeiro (ligue “Mover paredes” e clique nela).'; return; }
    const p = placed[selected]; const delta = parseFloat(b.dataset.rot) * Math.PI / 180;
    const cxm = p.px + Math.cos(p.angle) * p.d.wall.comprimentoM / 2, czm = p.pz + Math.sin(p.angle) * p.d.wall.comprimentoM / 2;
    const na = p.angle + delta; const npx = cxm - Math.cos(na) * p.d.wall.comprimentoM / 2, npz = czm - Math.sin(na) * p.d.wall.comprimentoM / 2;
    const snap = findSnap(selected, npx, npz);
    p.angle = na; p.px = npx + (snap ? snap.dx : 0); p.pz = npz + (snap ? snap.dz : 0); syncGroup(p);
    if (snap) document.getElementById('msg3d').textContent = 'Encaixe: ' + snap.label;
    listUnioes();
  }));
  document.getElementById('btnSalvarLayout').addEventListener('click', async () => {
    const msg = document.getElementById('msg3d'); msg.textContent = 'Salvando…';
    const updates = placed.map(p => {
      const x1 = (p.px + meta.cx) * meta.perMeter, y1 = (p.pz + meta.cz) * meta.perMeter, lenPx = p.d.wall.comprimentoM * meta.perMeter;
      const x2 = x1 + Math.cos(p.angle) * lenPx, y2 = y1 + Math.sin(p.angle) * lenPx;
      const cl = v => Math.min(0.995, Math.max(0.005, v));
      return { wallId: p.d.id, px: p.px, pz: p.pz, angle: p.angle, geom: { x1: cl(x1 / meta.CW), y1: cl(y1 / meta.CH), x2: cl(x2 / meta.CW), y2: cl(y2 / meta.CH) } };
    });
    try {
      const fd = new FormData(); fd.append('action', 'save_layout'); fd.append('csrf', window.CSRF); fd.append('project_id', window.PROJECT_ID); fd.append('updates', JSON.stringify(updates));
      const r = await fetch('api.php', { method: 'POST', body: fd }); const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Falha ao salvar.');
      msg.textContent = 'Posição salva.' + (j.applied && j.applied.length ? ' ' + j.applied.join(' • ') : ' Nenhuma união nova.');
      listUnioes();
    } catch (e) { msg.textContent = e.message; }
  });
  (function loop() { requestAnimationFrame(loop); if (auto) { camAngle += 0.003; applyCam('geral'); } renderer.render(scene, camera); })();
  window.addEventListener('resize', () => { camera.aspect = container.clientWidth / 560; camera.updateProjectionMatrix(); renderer.setSize(container.clientWidth, 560); });
})();
