// Scanner da planta: detecção de paredes e vãos nos pixels da imagem.
//
// Funciona no navegador, sobre um canvas. A leitura foi ajustada nas
// plantas reais do usuário (planta CAD de linhas finas coloridas sobre
// fundo claro com grade e cotas, planta de paredes grossas coloridas e
// esboço de caneta em papel amassado levemente torto):
//
// 1. Margens uniformes (barras pretas de captura de tela, bordas brancas
//    de foto) são cortadas antes da análise, senão estragam o contraste.
// 2. O traço é medido contra o fundo LOCAL (média borrada da imagem) e
//    contra o fundo global, e também pela cor (croma): linha fina azul
//    ou marrom conta como traço mesmo sendo clara, enquanto a grade
//    clara de fundo (quase sem contraste local) fica de fora, e a sombra
//    de uma ruga do papel não vira parede porque o fundo local a acompanha.
// 3. Faixas horizontais/verticais de traço viram paredes; as duas bordas
//    de uma parede grossa (ou as duas linhas de uma parede dupla) são
//    unidas numa parede só. O acompanhamento tolera desvio de alguns
//    pixels por linha, então foto levemente torta continua lendo.
// 4. Linhas de cota e setas de dimensão são descartadas: são finas,
//    ficam fora do retângulo das paredes grossas ou correm paralelas
//    coladas numa parede bem mais grossa que cobre o trecho delas.
// 5. Dentro de cada parede, trechos longos sem traço viram sugestão de
//    vão (porta/janela). O resultado é sempre uma SUGESTÃO que o usuário
//    confirma antes de aceitar.

export interface DetectedWall {
  // Coordenadas normalizadas (0..1) na imagem.
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  horizontal: boolean;
  lenPx: number;
  thicknessPx: number;
}

export interface DetectedGap {
  wallIndex: number;
  centerPx: number; // distância do início da parede até o centro do vão (px da análise)
  widthPx: number;
}

export interface DetectionResult {
  walls: DetectedWall[];
  gaps: DetectedGap[];
  width: number; // px da imagem analisada
  height: number;
}

interface Run {
  start: number;
  end: number;
}

function runsOf(mask: Uint8Array, offset: number, length: number, step: number): Run[] {
  const runs: Run[] = [];
  let s = -1;
  for (let i = 0; i < length; i++) {
    if (mask[offset + i * step]) {
      if (s < 0) s = i;
    } else if (s >= 0) {
      runs.push({ start: s, end: i - 1 });
      s = -1;
    }
  }
  if (s >= 0) runs.push({ start: s, end: length - 1 });
  return runs;
}

interface BandWork {
  firstLine: number;
  lastLine: number;
  lastStart: number;
  lastEnd: number;
  start: number;
  end: number;
}

interface Band {
  startLine: number;
  endLine: number;
  start: number;
  end: number;
}

/**
 * Agrupa linhas consecutivas com traços sobrepostos em faixas (paredes).
 * O acompanhamento compara cada traço com o último traço da faixa e
 * tolera desvio de até 6 px e até 2 linhas de falha — é o que permite
 * ler parede torta de foto inclinada e traço de caneta tremido.
 */
function extractBands(lineRuns: Run[][], minRun: number): Band[] {
  const done: BandWork[] = [];
  let active: BandWork[] = [];
  for (let line = 0; line < lineRuns.length; line++) {
    const runs = (lineRuns[line] ?? []).filter((r) => r.end - r.start >= minRun);
    const next: BandWork[] = [];
    const used = new Set<number>();
    for (const run of runs) {
      let matched: BandWork | undefined;
      for (let i = 0; i < active.length; i++) {
        if (used.has(i)) continue;
        const b = active[i]!;
        const overlap = Math.min(b.lastEnd, run.end) - Math.max(b.lastStart, run.start);
        const minLen = Math.min(b.lastEnd - b.lastStart, run.end - run.start);
        const cDist = Math.abs((b.lastStart + b.lastEnd) / 2 - (run.start + run.end) / 2);
        if (overlap >= 0.35 * minLen || cDist <= 6) {
          matched = b;
          used.add(i);
          break;
        }
      }
      if (matched) {
        matched.lastLine = line;
        matched.lastStart = run.start;
        matched.lastEnd = run.end;
        matched.start = Math.min(matched.start, run.start);
        matched.end = Math.max(matched.end, run.end);
        next.push(matched);
      } else {
        next.push({
          firstLine: line,
          lastLine: line,
          lastStart: run.start,
          lastEnd: run.end,
          start: run.start,
          end: run.end,
        });
      }
    }
    for (let i = 0; i < active.length; i++) {
      if (used.has(i)) continue;
      const b = active[i]!;
      if (line - b.lastLine <= 2) next.push(b);
      else done.push(b);
    }
    active = next;
  }
  for (const b of active) done.push(b);
  return done.map((b) => ({
    startLine: b.firstLine,
    endLine: b.lastLine,
    start: b.start,
    end: b.end,
  }));
}

/**
 * Une faixas paralelas próximas cujos trechos se sobrepõem: são as duas
 * bordas de uma parede grossa (ou as duas linhas de uma parede dupla de
 * CAD) e devem virar uma parede só, com a espessura externa.
 */
function mergeParallel(bands: Band[], maxDist: number): Band[] {
  const list = [...bands];
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const b = list[i]!;
        const n = list[j]!;
        const c1 = (b.startLine + b.endLine) / 2;
        const c2 = (n.startLine + n.endLine) / 2;
        if (Math.abs(c2 - c1) > maxDist) continue;
        const overlap = Math.min(b.end, n.end) - Math.max(b.start, n.start);
        const shorter = Math.min(b.end - b.start, n.end - n.start);
        if (overlap >= 0.3 * shorter) {
          const merged: Band = {
            startLine: Math.min(b.startLine, n.startLine),
            endLine: Math.max(b.endLine, n.endLine),
            start: Math.min(b.start, n.start),
            end: Math.max(b.end, n.end),
          };
          list.splice(j, 1);
          list.splice(i, 1);
          list.push(merged);
          changed = true;
          break outer;
        }
      }
    }
  }
  return list;
}

interface WallRec {
  horiz: boolean;
  lineC: number; // linha central, em px da imagem analisada
  spanS: number; // início do trecho, em px da imagem analisada
  spanE: number;
  thick: number;
  touches: number;
}

export function analyzePlanImage(img: HTMLImageElement): DetectionResult {
  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(2, Math.round(img.naturalWidth * scale));
  const h = Math.max(2, Math.round(img.naturalHeight * scale));
  const empty: DetectionResult = { walls: [], gaps: [], width: w, height: h };
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const cx = canvas.getContext("2d", { willReadFrequently: true });
  if (!cx) return empty;
  cx.drawImage(img, 0, 0, w, h);
  let data: ImageData;
  try {
    data = cx.getImageData(0, 0, w, h);
  } catch {
    // Imagem de outra origem sem CORS: não dá para ler os pixels.
    return empty;
  }
  const gray = new Float64Array(w * h);
  const chroma = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = data.data[i * 4] ?? 0;
    const g = data.data[i * 4 + 1] ?? 0;
    const b = data.data[i * 4 + 2] ?? 0;
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    chroma[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }

  // --- Corte das margens uniformes (barra preta de captura, borda branca
  // de foto): uma linha em que 92%+ dos pixels são quase pretos ou quase
  // brancos não faz parte da planta.
  const extremeFracCol = (x: number): number => {
    let dark = 0;
    let bright = 0;
    for (let y = 0; y < h; y++) {
      const v = gray[y * w + x] ?? 0;
      if (v <= 60) dark++;
      else if (v >= 250) bright++;
    }
    return Math.max(dark, bright) / h;
  };
  const extremeFracRow = (y: number): number => {
    let dark = 0;
    let bright = 0;
    for (let x = 0; x < w; x++) {
      const v = gray[y * w + x] ?? 0;
      if (v <= 60) dark++;
      else if (v >= 250) bright++;
    }
    return Math.max(dark, bright) / w;
  };
  let x0 = 0;
  while (x0 < w * 0.35 && extremeFracCol(x0) >= 0.92) x0++;
  let x1 = w - 1;
  while (x1 > w * 0.65 && extremeFracCol(x1) >= 0.92) x1--;
  let y0 = 0;
  while (y0 < h * 0.35 && extremeFracRow(y0) >= 0.92) y0++;
  let y1 = h - 1;
  while (y1 > h * 0.65 && extremeFracRow(y1) >= 0.92) y1--;
  if (x1 - x0 < 40 || y1 - y0 < 40) {
    x0 = 0;
    x1 = w - 1;
    y0 = 0;
    y1 = h - 1;
  }
  const cw = x1 - x0 + 1;
  const chh = y1 - y0 + 1;

  // --- Fundo global (mediana) e fundo local (média borrada por imagem
  // integral): o traço é o que se destaca do fundo ao redor dele.
  const sorted: number[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) sorted.push(gray[y * w + x] ?? 0);
  }
  sorted.sort((a, b) => a - b);
  const bgGlobal = sorted[Math.floor(sorted.length / 2)] ?? 255;

  const integral = new Float64Array((cw + 1) * (chh + 1));
  for (let y = 0; y < chh; y++) {
    let rowSum = 0;
    for (let x = 0; x < cw; x++) {
      rowSum += gray[(y0 + y) * w + (x0 + x)] ?? 0;
      integral[(y + 1) * (cw + 1) + (x + 1)] =
        (integral[y * (cw + 1) + (x + 1)] ?? 0) + rowSum;
    }
  }
  const blurR = Math.max(10, Math.floor(Math.min(cw, chh) / 14));
  const bgLocalAt = (x: number, y: number): number => {
    const xa = Math.max(0, x - blurR);
    const xb = Math.min(cw - 1, x + blurR);
    const ya = Math.max(0, y - blurR);
    const yb = Math.min(chh - 1, y + blurR);
    const A = integral[ya * (cw + 1) + xa] ?? 0;
    const B = integral[ya * (cw + 1) + (xb + 1)] ?? 0;
    const C = integral[(yb + 1) * (cw + 1) + xa] ?? 0;
    const D = integral[(yb + 1) * (cw + 1) + (xb + 1)] ?? 0;
    return (D - B - C + A) / ((xb - xa + 1) * (yb - ya + 1));
  };

  // --- Máscara de traço (na imagem inteira; fora do corte fica 0).
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < chh; y++) {
    for (let x = 0; x < cw; x++) {
      const gi = (y0 + y) * w + (x0 + x);
      const gv = gray[gi] ?? 255;
      const bgL = bgLocalAt(x, y);
      if (gv < bgL - 20 || gv < bgGlobal - 38 || ((chroma[gi] ?? 0) >= 40 && gv < bgL - 8)) {
        mask[gi] = 1;
      }
    }
  }

  const minRunH = Math.max(24, Math.round(cw * 0.07));
  const minRunV = Math.max(24, Math.round(chh * 0.07));
  const maxThick = Math.max(12, Math.round(Math.min(cw, chh) * 0.044));
  const mergeDist = Math.max(6, Math.round(Math.min(cw, chh) * 0.022));

  const rowRuns: Run[][] = [];
  for (let y = 0; y < chh; y++) rowRuns.push(runsOf(mask, (y0 + y) * w + x0, cw, 1));
  const colRuns: Run[][] = [];
  for (let x = 0; x < cw; x++) colRuns.push(runsOf(mask, y0 * w + (x0 + x), chh, w));

  const hBands = mergeParallel(extractBands(rowRuns, minRunH), mergeDist);
  const vBands = mergeParallel(extractBands(colRuns, minRunV), mergeDist);

  let walls: WallRec[] = [];
  const pushBand = (b: Band, horiz: boolean) => {
    const thick = b.endLine - b.startLine + 1;
    const c = (b.startLine + b.endLine) / 2;
    if (horiz) {
      walls.push({ horiz, lineC: y0 + c, spanS: x0 + b.start, spanE: x0 + b.end, thick, touches: 0 });
    } else {
      walls.push({ horiz, lineC: x0 + c, spanS: y0 + b.start, spanE: y0 + b.end, thick, touches: 0 });
    }
  };
  for (const b of hBands) pushBand(b, true);
  for (const b of vBands) pushBand(b, false);

  // Espessura absurda (mancha, bloco preenchido, texto grosso) não é parede.
  walls = walls.filter(
    (wl) => wl.thick <= maxThick && wl.thick <= 0.25 * Math.max(1, wl.spanE - wl.spanS),
  );

  // Cobertura de traço ao longo do trecho (para aparar pontas e achar vãos).
  const coverage = (wl: WallRec, p: number): number => {
    const half = Math.floor(Math.max(2, Math.round(wl.thick)) / 2);
    let darkCount = 0;
    let total = 0;
    for (let t = -half; t <= half; t++) {
      let px: number;
      let py: number;
      if (wl.horiz) {
        px = Math.round(wl.spanS) + p;
        py = Math.round(wl.lineC) + t;
      } else {
        px = Math.round(wl.lineC) + t;
        py = Math.round(wl.spanS) + p;
      }
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      total++;
      if (mask[py * w + px]) darkCount++;
    }
    return total > 0 ? darkCount / total : 1;
  };

  // Apara as pontas com pouca cobertura: são os risquinhos das linhas de
  // cota que grudaram no trecho da parede e esticariam a medida.
  for (const wl of walls) {
    const length = Math.round(wl.spanE - wl.spanS);
    const maxTrim = Math.round(length * 0.1);
    let t0 = 0;
    while (t0 < maxTrim && coverage(wl, t0) < 0.35) t0++;
    let t1 = 0;
    while (t1 < maxTrim && coverage(wl, length - 1 - t1) < 0.35) t1++;
    if (t0 + t1 > 0 && length - t0 - t1 >= 20) {
      wl.spanS += t0;
      wl.spanE -= t1;
    }
  }

  // Encontros: extremidade encostando numa parede perpendicular.
  const norm = (wl: WallRec): { s: number; e: number; c: number } =>
    wl.horiz
      ? { s: wl.spanS / w, e: wl.spanE / w, c: wl.lineC / h }
      : { s: wl.spanS / h, e: wl.spanE / h, c: wl.lineC / w };
  for (const wl of walls) {
    const a = norm(wl);
    let n = 0;
    for (const o of walls) {
      if (o === wl || o.horiz === wl.horiz) continue;
      const b = norm(o);
      const ends: [number, number][] = wl.horiz
        ? [
            [a.s, a.c],
            [a.e, a.c],
          ]
        : [
            [a.c, a.s],
            [a.c, a.e],
          ];
      for (const [ex, ey] of ends) {
        const along = wl.horiz ? ey : ex;
        const across = wl.horiz ? ex : ey;
        if (Math.abs(across - b.c) <= 0.03 && along >= b.s - 0.03 && along <= b.e + 0.03) {
          n++;
          break;
        }
      }
    }
    wl.touches = n;
  }

  const thickV = () => walls.filter((wl) => !wl.horiz && wl.thick >= 4);
  const thickH = () => walls.filter((wl) => wl.horiz && wl.thick >= 4);

  // Regra do retângulo: faixa fora do alcance dos trechos das paredes
  // grossas perpendiculares é linha de cota, tenha a espessura que tiver.
  const tolB = Math.max(6, 0.02 * Math.max(w, h));
  if (thickV().length >= 2) {
    const lo = Math.min(...thickV().map((wl) => wl.spanS)) - tolB;
    const hi = Math.max(...thickV().map((wl) => wl.spanE)) + tolB;
    walls = walls.filter((wl) => !wl.horiz || (wl.lineC >= lo && wl.lineC <= hi));
  }
  if (thickH().length >= 2) {
    const lo = Math.min(...thickH().map((wl) => wl.spanS)) - tolB;
    const hi = Math.max(...thickH().map((wl) => wl.spanE)) + tolB;
    walls = walls.filter((wl) => wl.horiz || (wl.lineC >= lo && wl.lineC <= hi));
  }
  // Faixa cujo trecho inteiro cai fora do alcance das linhas centrais das
  // paredes grossas perpendiculares não pertence à rede de paredes.
  if (thickV().length >= 2) {
    const lo = Math.min(...thickV().map((wl) => wl.lineC)) - 0.04 * w;
    const hi = Math.max(...thickV().map((wl) => wl.lineC)) + 0.04 * w;
    walls = walls.filter((wl) => !wl.horiz || (wl.spanE >= lo && wl.spanS <= hi));
  }
  if (thickH().length >= 2) {
    const lo = Math.min(...thickH().map((wl) => wl.lineC)) - 0.04 * h;
    const hi = Math.max(...thickH().map((wl) => wl.lineC)) + 0.04 * h;
    walls = walls.filter((wl) => wl.horiz || (wl.spanE >= lo && wl.spanS <= hi));
  }

  // Faixas finas: só ficam se forem parede de verdade (encostam em outra
  // parede e estão dentro do retângulo das paredes grossas).
  {
    const tv = thickV();
    const th = thickH();
    const bx0 = tv.length ? Math.min(...tv.map((wl) => wl.lineC)) : null;
    const bx1 = tv.length ? Math.max(...tv.map((wl) => wl.lineC)) : null;
    const by0 = th.length ? Math.min(...th.map((wl) => wl.lineC)) : null;
    const by1 = th.length ? Math.max(...th.map((wl) => wl.lineC)) : null;
    walls = walls.filter((wl) => {
      if (wl.thick >= 4) return true;
      if (wl.thick < 2 || wl.touches < 1) return false;
      if (wl.horiz && by0 != null && by1 != null && (wl.lineC < by0 - 3 || wl.lineC > by1 + 3)) {
        return false;
      }
      if (!wl.horiz && bx0 != null && bx1 != null && (wl.lineC < bx0 - 3 || wl.lineC > bx1 + 3)) {
        return false;
      }
      return true;
    });
  }

  // Sombra de parede: faixa paralela colada numa parede mais grossa que
  // cobre quase todo o trecho dela é a linha de cota daquela parede.
  {
    const shadowDist = Math.max(12, 0.075 * Math.min(w, h));
    walls = walls.filter((wl, i) => {
      const span = wl.spanE - wl.spanS;
      if (span <= 0) return false;
      let cover = 0;
      walls.forEach((o, j) => {
        if (j === i || o.horiz !== wl.horiz) return;
        if (o.thick <= wl.thick) return;
        if (Math.abs(o.lineC - wl.lineC) > shadowDist) return;
        cover += Math.max(0, Math.min(o.spanE, wl.spanE) - Math.max(o.spanS, wl.spanS));
      });
      return cover < 0.6 * span;
    });
  }

  const outWalls: DetectedWall[] = walls.map((wl) =>
    wl.horiz
      ? {
          x1: wl.spanS / w,
          y1: wl.lineC / h,
          x2: wl.spanE / w,
          y2: wl.lineC / h,
          horizontal: true,
          lenPx: wl.spanE - wl.spanS,
          thicknessPx: wl.thick,
        }
      : {
          x1: wl.lineC / w,
          y1: wl.spanS / h,
          x2: wl.lineC / w,
          y2: wl.spanE / h,
          horizontal: false,
          lenPx: wl.spanE - wl.spanS,
          thicknessPx: wl.thick,
        },
  );

  // Vãos: trechos longos sem traço dentro da faixa de cada parede.
  const gaps: DetectedGap[] = [];
  walls.forEach((wl, wi) => {
    const len = Math.round(wl.spanE - wl.spanS);
    const margin = Math.max(Math.round(len * 0.04), Math.round(wl.thick));
    let gapStart = -1;
    for (let p = margin; p < len - margin; p++) {
      const empty = coverage(wl, p) < 0.35;
      if (empty && gapStart < 0) gapStart = p;
      if ((!empty || p === len - margin - 1) && gapStart >= 0) {
        const gapEnd = empty ? p : p - 1;
        const gw = gapEnd - gapStart + 1;
        if (gw >= 12 && gw <= len * 0.35) {
          gaps.push({ wallIndex: wi, centerPx: gapStart + gw / 2, widthPx: gw });
        }
        gapStart = -1;
      }
    }
  });

  return { walls: outWalls, gaps, width: w, height: h };
}

/** Sugere o encontro de cada extremidade: L (canto), T (encosta no meio de outra) ou livre. */
export function suggestConnections(
  walls: DetectedWall[],
): { start: "livre" | "L" | "T"; end: "livre" | "L" | "T" }[] {
  const tol = 0.035; // tolerância em coordenadas normalizadas
  const near = (a: number, b: number) => Math.abs(a - b) <= tol;
  return walls.map((w, i) => {
    const ends: { x: number; y: number }[] = [
      { x: w.x1, y: w.y1 },
      { x: w.x2, y: w.y2 },
    ];
    const result: ("livre" | "L" | "T")[] = ends.map((e) => {
      let conn: "livre" | "L" | "T" = "livre";
      walls.forEach((o, j) => {
        if (j === i) return;
        // Encosta numa extremidade da outra parede -> canto em L.
        if (
          (near(e.x, o.x1) && near(e.y, o.y1)) ||
          (near(e.x, o.x2) && near(e.y, o.y2))
        ) {
          conn = "L";
        }
        // Encosta no meio da outra parede -> encontro em T.
        if (conn === "livre") {
          if (o.horizontal) {
            const minX = Math.min(o.x1, o.x2) + tol;
            const maxX = Math.max(o.x1, o.x2) - tol;
            if (near(e.y, o.y1) && e.x > minX && e.x < maxX) conn = "T";
          } else {
            const minY = Math.min(o.y1, o.y2) + tol;
            const maxY = Math.max(o.y1, o.y2) - tol;
            if (near(e.x, o.x1) && e.y > minY && e.y < maxY) conn = "T";
          }
        }
      });
      return conn;
    });
    return { start: result[0] ?? "livre", end: result[1] ?? "livre" };
  });
}
