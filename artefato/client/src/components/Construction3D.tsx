// Construção em 3D gerada das paredes já moduladas do projeto.
//
// Cada parede entra com a paginação real da modulação: todas as
// fiadas, bloco a bloco, com as cores do desenho 2D — bloco inteiro
// em azul-claro, meio bloco em verde, amarrações (L, T e extremidade)
// em vermelho, canaleta em âmbar, compensador em laranja —, os vãos
// de portas e janelas abertos (com vidro nas janelas e folha nas
// portas), os pontos de graute em vermelho e a coluna violeta SÓ do
// pilar em cada ponto de bloco pilar, na altura dela (pode passar da
// altura da parede). A peça de amarração na vertical (o B34 do T e o
// B34 do L nas fiadas pares) corre ao longo da parede perpendicular:
// em 3D ela aparece cruzando a parede, com a testa nesta parede.
//
// Posição das paredes: quando a parede tem geometria da planta
// (geom), ela entra na posição e no ângulo da planta, na escala média
// das paredes com geometria — a construção monta como na planta.
// Sem geometria, as paredes ficam enfileiradas, uma ao lado da
// outra, com 1,5 m de respiro.
//
// Mover paredes: com o modo "Mover paredes" ligado, dá para tocar
// numa parede e arrastá-la pelo chão até o local desejado (botões de
// girar ajustam o ângulo da parede selecionada). Ao soltar, a nova
// posição é salva no projeto (vira a geometria da parede). Se a
// ponta da parede arrastada encosta na ponta de outra parede, as
// duas se unem em L; se encosta no meio de outra parede, a união é
// em T. A união fica registrada nas paredes (encontro L/T na ponta e
// encontro no meio da outra parede) e vale para a amarração da
// modulação. Arrastar a parede para longe desfaz a união daquele par.
//
// Controles (modo de ver): arrastar gira, roda do mouse ou pinça
// aproxima/afasta, arrastar com o botão direito (ou dois dedos)
// desloca a vista — dá para ver a construção de todos os lados.

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
coursePitchCm,
modulateWall,
type BlockSpec,
type ConnType,
type PieceKind,
type WallInput,
type WallModulation,
} from "../lib/modulation";
import { PIECE_FILL, PILAR_FILL } from "../lib/drawings";

export interface GeomRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Atualização de posição/união de uma parede, para salvar no projeto. */
export interface WallLayoutUpdate {
  wallId: number;
  geom: GeomRect;
  startConn: ConnType;
  endConn: ConnType;
  /** Encontros em T no meio da parede (posições em cm a partir do início). */
  midConns: number[];
}

interface PlacedWall {
  wall: WallInput;
  mod: WallModulation;
  /** Posição do início da parede no mundo (m) e ângulo no plano (rad). */
  px: number;
  pz: number;
  angle: number;
}

/** Transformação entre a geometria salva (geom) e o mundo 3D. */
interface PlaceMeta {
  perMeter: number;
  cx: number;
  cz: number;
  CW: number;
  CH: number;
}

const KIND_ORDER: PieceKind[] = [
  "inteiro",
  "meio",
  "amarrL",
  "amarrT",
  "amarrEnd",
  "canaleta",
  "compensador",
];

/**
 * Posiciona as paredes no plano: com geometria da planta, posição e
 * ângulo reais (escala média das paredes com geometria, como no
 * desenho da planta); sem geometria, enfileiradas ao lado das demais.
 * No fim, tudo é recentrado na origem. Devolve também a transformação
 * usada, para converter uma posição do mundo de volta em geometria.
 */
function placeWalls(
  walls: WallInput[],
  mods: WallModulation[],
  geoms: Map<number, GeomRect>,
  aspect: number,
): { list: PlacedWall[]; meta: PlaceMeta } {
  const CW = 1000;
  const CH = Math.round(
    1000 * Math.min(1.4, Math.max(0.35, aspect || 0.75)),
  );
  const withGeom: { i: number; p1: { x: number; y: number }; angle: number }[] =
    [];
  let perMeterSum = 0;
  let perMeterN = 0;
  walls.forEach((w, i) => {
    const g = geoms.get(w.id);
    if (!g) return;
    const p1 = { x: g.x1 * CW, y: g.y1 * CH };
    const p2 = { x: g.x2 * CW, y: g.y2 * CH };
    const lenPx = Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    perMeterSum += lenPx / Math.max(0.1, w.comprimentoM);
    perMeterN++;
    withGeom.push({ i, p1, angle: Math.atan2(p2.y - p1.y, p2.x - p1.x) });
  });
  const perMeter = perMeterN > 0 ? perMeterSum / perMeterN : 100;

  const placed: (PlacedWall | null)[] = walls.map(() => null);
  let maxZ = 0;
  let minX = 0;
  for (const { i, p1, angle } of withGeom) {
    const w = walls[i]!;
    const px = p1.x / perMeter;
    const pz = p1.y / perMeter;
    placed[i] = { wall: w, mod: mods[i]!, px, pz, angle };
    maxZ = Math.max(maxZ, pz, pz + Math.sin(angle) * w.comprimentoM);
    minX = Math.min(minX, px);
  }
  // Paredes sem geometria: enfileiradas abaixo da planta (ou na
  // origem, quando nenhuma parede tem geometria).
  let cursorX = minX;
  const rowZ = perMeterN > 0 ? maxZ + 2.5 : 0;
  walls.forEach((w, i) => {
    if (placed[i]) return;
    placed[i] = { wall: w, mod: mods[i]!, px: cursorX, pz: rowZ, angle: 0 };
    cursorX += w.comprimentoM + 1.5;
  });
  const list = placed.filter((p): p is PlacedWall => p != null);
  // Recentra a construção na origem.
  let bx0 = Infinity;
  let bz0 = Infinity;
  let bx1 = -Infinity;
  let bz1 = -Infinity;
  for (const p of list) {
    const ex = p.px + Math.cos(p.angle) * p.wall.comprimentoM;
    const ez = p.pz + Math.sin(p.angle) * p.wall.comprimentoM;
    bx0 = Math.min(bx0, p.px, ex);
    bx1 = Math.max(bx1, p.px, ex);
    bz0 = Math.min(bz0, p.pz, ez);
    bz1 = Math.max(bz1, p.pz, ez);
  }
  let cx = 0;
  let cz = 0;
  if (list.length > 0 && Number.isFinite(bx0)) {
    cx = (bx0 + bx1) / 2;
    cz = (bz0 + bz1) / 2;
    for (const p of list) {
      p.px -= cx;
      p.pz -= cz;
    }
  }
  return { list, meta: { perMeter, cx, cz, CW, CH } };
}

/** Converte a posição/ângulo de uma parede no mundo para a geometria salva. */
function geomOf(p: PlacedWall, meta: PlaceMeta): GeomRect {
  const clamp01 = (v: number) => Math.min(0.995, Math.max(0.005, v));
  const x1 = (p.px + meta.cx) * meta.perMeter;
  const y1 = (p.pz + meta.cz) * meta.perMeter;
  const lenPx = p.wall.comprimentoM * meta.perMeter;
  const x2 = x1 + Math.cos(p.angle) * lenPx;
  const y2 = y1 + Math.sin(p.angle) * lenPx;
  return {
    x1: clamp01(x1 / meta.CW),
    y1: clamp01(y1 / meta.CH),
    x2: clamp01(x2 / meta.CW),
    y2: clamp01(y2 / meta.CH),
  };
}

// ---------------------------------------------------------------------------
// Contatos entre paredes (uniões em L e em T), a partir das posições
// ---------------------------------------------------------------------------

type EndIdx = 0 | 1;

type Contact =
  | { kind: "L"; aEnd: EndIdx; bEnd: EndIdx }
  | { kind: "T"; endWall: number; end: EndIdx; midWall: number; midPosCm: number };

function endsOf(p: PlacedWall): [{ x: number; z: number }, { x: number; z: number }] {
  const ex = p.px + Math.cos(p.angle) * p.wall.comprimentoM;
  const ez = p.pz + Math.sin(p.angle) * p.wall.comprimentoM;
  return [
    { x: p.px, z: p.pz },
    { x: ex, z: ez },
  ];
}

/** Projeção de um ponto no segmento da parede: t (0..1) e distância (m). */
function projectOnWall(
  pt: { x: number; z: number },
  p: PlacedWall,
): { t: number; dist: number; x: number; z: number } {
  const [a, b] = endsOf(p);
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz || 1;
  const tRaw = ((pt.x - a.x) * dx + (pt.z - a.z) * dz) / len2;
  const t = Math.min(1, Math.max(0, tRaw));
  const x = a.x + dx * t;
  const z = a.z + dz * t;
  return { t, dist: Math.hypot(pt.x - x, pt.z - z), x, z };
}

/**
 * Contatos entre duas paredes colocadas: ponta com ponta (L) e ponta
 * no meio da outra (T). `eps` é a distância máxima (m) para contar
 * como encostado.
 */
function pairContacts(
  list: PlacedWall[],
  i: number,
  j: number,
  eps: number,
): Contact[] {
  const A = list[i]!;
  const B = list[j]!;
  const ea = endsOf(A);
  const eb = endsOf(B);
  const out: Contact[] = [];
  const lDone = new Set<string>();
  for (const ai of [0, 1] as EndIdx[]) {
    for (const bj of [0, 1] as EndIdx[]) {
      if (Math.hypot(ea[ai].x - eb[bj].x, ea[ai].z - eb[bj].z) <= eps) {
        out.push({ kind: "L", aEnd: ai, bEnd: bj });
        lDone.add(`${ai}-${bj}`);
      }
    }
  }
  // Ponta de A no meio de B (e o contrário), longe das pontas de B.
  for (const ai of [0, 1] as EndIdx[]) {
    if ([0, 1].some((bj) => lDone.has(`${ai}-${bj}`))) continue;
    const pr = projectOnWall(ea[ai], B);
    if (pr.dist <= eps && pr.t > 0.02 && pr.t < 0.98) {
      const posCm = Math.round(pr.t * B.wall.comprimentoM * 100);
      if (posCm > 20 && posCm < B.wall.comprimentoM * 100 - 20) {
        out.push({ kind: "T", endWall: i, end: ai, midWall: j, midPosCm: posCm });
      }
    }
  }
  for (const bj of [0, 1] as EndIdx[]) {
    if ([0, 1].some((ai) => lDone.has(`${ai}-${bj}`))) continue;
    const pr = projectOnWall(eb[bj], A);
    if (pr.dist <= eps && pr.t > 0.02 && pr.t < 0.98) {
      const posCm = Math.round(pr.t * A.wall.comprimentoM * 100);
      if (posCm > 20 && posCm < A.wall.comprimentoM * 100 - 20) {
        out.push({ kind: "T", endWall: j, end: bj, midWall: i, midPosCm: posCm });
      }
    }
  }
  return out;
}

/** Todos os contatos de um conjunto de paredes colocadas. */
function allContacts(list: PlacedWall[], eps: number): Map<string, Contact & { i: number; j: number }> {
  const map = new Map<string, Contact & { i: number; j: number }>();
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      for (const c of pairContacts(list, i, j, eps)) {
        const key =
          c.kind === "L"
            ? `L:${list[i]!.wall.id}:${c.aEnd}:${list[j]!.wall.id}:${c.bEnd}`
            : `T:${list[c.endWall]!.wall.id}:${c.end}:${list[c.midWall]!.wall.id}:${c.midPosCm}`;
        map.set(key, { ...c, i, j });
      }
    }
  }
  return map;
}

interface SceneApi {
  focusWall: (index: number | null) => void;
  setView: (view: "persp" | "topo" | "frente") => void;
  setAutoRotate: (on: boolean) => void;
  setMoveMode: (on: boolean) => void;
  highlight: (wallId: number | null) => void;
  rotateSelected: (deltaDeg: number) => void;
}

export function Construction3D({
  spec,
  wallHeight,
  walls,
  geoms,
  aspect,
  onSaveLayout,
}: {
  spec: BlockSpec;
  wallHeight: number;
  walls: WallInput[];
  geoms: Map<number, GeomRect>;
  aspect: number;
  onSaveLayout?: (updates: WallLayoutUpdate[]) => Promise<boolean>;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<SceneApi | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [snapLabel, setSnapLabel] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [autoRotate, setAutoRotateState] = useState<boolean>(() => {
    try {
      return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return true;
    }
  });
  // Últimos callbacks/estado para os manipuladores dentro da cena 3D.
  const cbRef = useRef({ onSaveLayout, moveMode, selectedId });
  cbRef.current = { onSaveLayout, moveMode, selectedId };
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  // Câmera guardada entre reconstruções da cena (ex.: após salvar).
  const camRef = useRef<{ pos: THREE.Vector3; tgt: THREE.Vector3 } | null>(null);

  const mods = useMemo(
    () => walls.map((w) => modulateWall(w, spec, wallHeight)),
    [walls, spec, wallHeight],
  );
  const { list: placed, meta } = useMemo(
    () => placeWalls(walls, mods, geoms, aspect),
    [walls, mods, geoms, aspect],
  );
  const totalPecas = useMemo(
    () => mods.reduce((a, m) => a + m.totalPecas, 0),
    [mods],
  );
  // Uniões que a geometria atual mostra (paredes com posição salva).
  const unions = useMemo(() => {
    const withGeom = placed.filter((p) => geoms.has(p.wall.id));
    const idx = new Map<PlacedWall, number>();
    placed.forEach((p, i) => idx.set(p, i));
    const out: { a: string; b: string; kind: "L" | "T" }[] = [];
    for (let a = 0; a < withGeom.length; a++) {
      for (let b = a + 1; b < withGeom.length; b++) {
        const cs = pairContacts(placed, idx.get(withGeom[a]!)!, idx.get(withGeom[b]!)!, 0.3);
        for (const c of cs) {
          out.push({
            a: withGeom[a]!.wall.nome,
            b: withGeom[b]!.wall.nome,
            kind: c.kind,
          });
        }
      }
    }
    return out;
  }, [placed, geoms]);
  // Assinatura dos dados: reconstrói a cena quando a modulação muda.
  const signature = useMemo(
    () =>
      JSON.stringify({
        spec,
        wallHeight,
        aspect,
        walls: walls.map((w) => [
          w.id,
          w.comprimentoM,
          w.alturaM,
          w.inicioTipo,
          w.fimTipo,
          w.encontrosMeio,
          w.pilares,
          w.pilarModelo,
          w.pilarEspacamentoM,
          w.vaos,
          w.divisa,
          geoms.get(w.id) ?? null,
        ]),
      }),
    [walls, spec, wallHeight, geoms, aspect],
  );

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let disposed = false;

    const onWindowError = (e: ErrorEvent) => {
      if (!disposed) {
        setError(
          `Algo não saiu bem na vista 3D: ${e.message || "erro desconhecido"}. Tente recarregar a página.`,
        );
      }
    };
    window.addEventListener("error", onWindowError);

    try {
      const CP = coursePitchCm(spec); // cm
      const blockH = spec.blockH / 100; // m
      const blockT = spec.blockT / 100; // m

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#0b1220");

      const camera = new THREE.PerspectiveCamera(
        45,
        Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight),
        0.1,
        2000,
      );

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      mount.appendChild(renderer.domElement);

      // Limites da construção (para enquadrar a câmera e a luz).
      let radius = 4;
      let maxH = 1;
      for (const p of placed) {
        radius = Math.max(
          radius,
          Math.hypot(p.px, p.pz),
          Math.hypot(
            p.px + Math.cos(p.angle) * p.wall.comprimentoM,
            p.pz + Math.sin(p.angle) * p.wall.comprimentoM,
          ),
        );
        maxH = Math.max(
          maxH,
          p.mod.alturaRealM,
          ...p.mod.pilarZonas.map((z) => z.alturaM),
        );
      }
      radius += 1.5;
      scene.fog = new THREE.Fog("#0b1220", radius * 4, radius * 9);

      // Luzes: céu/chão, sol com sombra e um preenchimento suave.
      scene.add(new THREE.HemisphereLight(0xdfeaff, 0x1a2436, 0.95));
      const sun = new THREE.DirectionalLight(0xffffff, 1.7);
      sun.position.set(radius * 0.9, radius * 1.5 + maxH, radius * 0.7);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -radius * 1.4;
      sun.shadow.camera.right = radius * 1.4;
      sun.shadow.camera.top = radius * 1.4;
      sun.shadow.camera.bottom = -radius * 1.4;
      sun.shadow.camera.far = radius * 5 + maxH * 2;
      sun.shadow.bias = -0.0004;
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0xbcd4ff, 0.35);
      fill.position.set(-radius, radius * 0.6, -radius * 0.8);
      scene.add(fill);

      // Chão e grade de referência.
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(radius * 3.2, 48),
        new THREE.MeshStandardMaterial({ color: "#0d1524", roughness: 1 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.18;
      ground.receiveShadow = true;
      scene.add(ground);
      const grid = new THREE.GridHelper(
        radius * 4,
        Math.max(8, Math.round(radius * 2)),
        0x2b4a73,
        0x1a2c44,
      );
      grid.position.y = -0.17;
      const gridMat = grid.material as THREE.Material;
      gridMat.transparent = true;
      gridMat.opacity = 0.5;
      scene.add(grid);

      // Materiais compartilhados (as cores do desenho 2D).
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const materials = new Map<PieceKind, THREE.MeshStandardMaterial>();
      for (const kind of KIND_ORDER) {
        materials.set(
          kind,
          new THREE.MeshStandardMaterial({
            color: PIECE_FILL[kind],
            roughness: 0.85,
            metalness: 0,
          }),
        );
      }
      const pilarMat = new THREE.MeshStandardMaterial({
        color: PILAR_FILL,
        roughness: 0.8,
        metalness: 0,
      });
      const grauteMat = new THREE.MeshStandardMaterial({
        color: "#d43a3a",
        roughness: 0.6,
        metalness: 0,
      });
      const fundMat = new THREE.MeshStandardMaterial({
        color: "#39465c",
        roughness: 1,
        metalness: 0,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: "#9fd8ef",
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      const doorMat = new THREE.MeshStandardMaterial({
        color: "#a5713f",
        roughness: 0.7,
        metalness: 0,
      });
      const cylGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 10);

      const dummy = new THREE.Object3D();
      const addInstances = (
        parent: THREE.Object3D,
        geo: THREE.BufferGeometry,
        mat: THREE.Material,
        mats: THREE.Matrix4[],
      ) => {
        if (mats.length === 0) return;
        const mesh = new THREE.InstancedMesh(geo, mat, mats.length);
        mats.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
      };
      const localMatrix = (
        cx: number,
        cy: number,
        cz: number,
        sx: number,
        sy: number,
        sz: number,
      ) => {
        dummy.position.set(cx, cy, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        return dummy.matrix.clone();
      };

      // Posições "vivas": o arrastar mexe nestas cópias e nos grupos;
      // `placed` (das props) continua sendo a posição salva de partida.
      const live: PlacedWall[] = placed.map((p) => ({ ...p }));
      const groups = new Map<number, THREE.Group>();
      const hlBoxes = new Map<number, THREE.LineSegments>();
      const hlGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));

      // Uma parede por grupo, na posição/ângulo do plano.
      placed.forEach((p, idx) => {
        const g = new THREE.Group();
        g.position.set(p.px, 0, p.pz);
        g.rotation.y = -p.angle;
        g.userData.wallId = p.wall.id;
        g.userData.index = idx;
        scene.add(g);
        groups.set(p.wall.id, g);
        const L = p.wall.comprimentoM;
        const vaos = p.wall.divisa ? [] : p.wall.vaos;

        // Caixa de destaque (seleção em amarelo, alvo da união em verde).
        const wallTop = Math.max(
          p.mod.alturaRealM,
          ...p.mod.pilarZonas.map((z) => z.alturaM),
        );
        const hl = new THREE.LineSegments(
          hlGeo,
          new THREE.LineBasicMaterial({ color: 0xf2bd55 }),
        );
        hl.scale.set(L + 0.1, wallTop + 0.1, blockT + 0.34);
        hl.position.set(L / 2, wallTop / 2, 0);
        hl.visible = false;
        g.add(hl);
        hlBoxes.set(p.wall.id, hl);

        // Baldrame: faixa de fundação sob a parede.
        const fund = new THREE.Mesh(boxGeo, fundMat);
        fund.scale.set(L + 0.3, 0.18, blockT + 0.24);
        fund.position.set(L / 2, -0.09, 0);
        fund.receiveShadow = true;
        fund.castShadow = true;
        g.add(fund);

        // Blocos de todas as fiadas, por tipo de peça.
        const byKind = new Map<PieceKind, THREE.Matrix4[]>();
        for (const course of p.mod.courses) {
          const yBase = (course.index * CP) / 100;
          for (const seg of course.segments) {
            for (const piece of seg.pieces) {
              let m: THREE.Matrix4;
              if (piece.orient === "V") {
                // Amarração na vertical: o bloco corre ao longo da
                // parede perpendicular — cruza esta parede, com a
                // testa (espessura) aparecendo nela.
                m = localMatrix(
                  (piece.x + piece.len / 2) / 100,
                  yBase + blockH / 2,
                  0,
                  blockT,
                  blockH,
                  Math.max(0.02, piece.len / 100 - 0.004),
                );
              } else {
                m = localMatrix(
                  (piece.x + piece.len / 2) / 100,
                  yBase + blockH / 2,
                  0,
                  Math.max(0.02, piece.len / 100 - 0.004),
                  blockH,
                  blockT,
                );
              }
              const arr = byKind.get(piece.kind) ?? [];
              arr.push(m);
              byKind.set(piece.kind, arr);
            }
          }
        }
        for (const kind of KIND_ORDER) {
          const mat = materials.get(kind);
          const arr = byKind.get(kind);
          if (mat && arr) addInstances(g, boxGeo, mat, arr);
        }

        // Coluna do pilar em cada ponto: um bloco pilar por fiada
        // da coluna, só o pilar no trecho dele (19 cm de espessura,
        // como o bloco pilar do catálogo), na altura da coluna.
        const pilarMats: THREE.Matrix4[] = [];
        for (const z of p.mod.pilarZonas) {
          for (let c = 0; c < z.fiadas; c++) {
            pilarMats.push(
              localMatrix(
                (z.x0 + z.x1) / 200,
                (c * CP) / 100 + blockH / 2,
                0,
                Math.max(0.02, (z.x1 - z.x0) / 100 - 0.004),
                blockH,
                0.19,
              ),
            );
          }
        }
        addInstances(g, boxGeo, pilarMat, pilarMats);

        // Pontos de graute: cilindros vermelhos finos, até o topo
        // da parede — ou até o topo da coluna, nos pontos de pilar.
        const grauteMats: THREE.Matrix4[] = [];
        for (const gx of p.mod.grauteXs) {
          const zona = p.mod.pilarZonas.find(
            (z) => gx >= z.x0 - 0.5 && gx <= z.x1 + 0.5,
          );
          const h = ((zona ? zona.fiadas : p.mod.fiadas) * CP) / 100;
          grauteMats.push(localMatrix(gx / 100, h / 2, 0, 1, h, 1));
        }
        addInstances(g, cylGeo, grauteMat, grauteMats);

        // Vãos: vidro nas janelas e folha entreaberta nas portas —
        // o vão em si já fica aberto pela paginação das fiadas.
        for (const o of vaos) {
          if (o.tipo === "janela") {
            const glass = new THREE.Mesh(boxGeo, glassMat);
            glass.scale.set(
              Math.max(0.02, o.larguraCm / 100 - 0.02),
              Math.max(0.02, o.alturaCm / 100 - 0.02),
              0.015,
            );
            glass.position.set(
              (o.posCm + o.larguraCm / 2) / 100,
              (o.peitorilCm + o.alturaCm / 2) / 100,
              0,
            );
            glass.renderOrder = 2;
            g.add(glass);
          } else {
            const hinge = new THREE.Group();
            hinge.position.set(o.posCm / 100, 0, 0);
            hinge.rotation.y = -0.55;
            const leaf = new THREE.Mesh(boxGeo, doorMat);
            leaf.scale.set(
              Math.max(0.02, o.larguraCm / 100 - 0.02),
              Math.max(0.02, o.alturaCm / 100 - 0.01),
              0.04,
            );
            leaf.position.set(o.larguraCm / 200, o.alturaCm / 200, 0);
            leaf.castShadow = true;
            hinge.add(leaf);
            g.add(hinge);
          }
        }
      });

      const setBox = (wallId: number | null, color: number | null) => {
        for (const [id, box] of hlBoxes) {
          if (id === wallId && color != null) {
            (box.material as THREE.LineBasicMaterial).color.setHex(color);
            box.visible = true;
          } else if (id !== cbRef.current.selectedId) {
            box.visible = false;
          }
        }
        const sel = cbRef.current.selectedId;
        if (sel != null && sel !== wallId) {
          const box = hlBoxes.get(sel);
          if (box) {
            (box.material as THREE.LineBasicMaterial).color.setHex(0xf2bd55);
            box.visible = true;
          }
        }
      };

      // Câmera e controles (girar, zoom e deslocar).
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 0.6;
      controls.maxDistance = radius * 7;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.autoRotateSpeed = 1.0;
      const homeTarget = new THREE.Vector3(0, maxH * 0.35, 0);
      const homePos = new THREE.Vector3(
        radius * 1.05,
        radius * 0.8 + maxH * 0.4,
        radius * 1.05,
      );
      if (camRef.current) {
        camera.position.copy(camRef.current.pos);
        controls.target.copy(camRef.current.tgt);
      } else {
        camera.position.copy(homePos);
        controls.target.copy(homeTarget);
      }
      controls.update();

      // Animação suave da câmera ao focar uma parede ou trocar a vista.
      const anim = {
        active: false,
        t: 0,
        fromPos: new THREE.Vector3(),
        toPos: new THREE.Vector3(),
        fromTg: new THREE.Vector3(),
        toTg: new THREE.Vector3(),
      };
      const flyTo = (pos: THREE.Vector3, tg: THREE.Vector3) => {
        anim.fromPos.copy(camera.position);
        anim.toPos.copy(pos);
        anim.fromTg.copy(controls.target);
        anim.toTg.copy(tg);
        anim.t = 0;
        anim.active = true;
      };

      // -----------------------------------------------------------------
      // Arrastar paredes pelo chão e registrar as uniões (L / T)
      // -----------------------------------------------------------------
      const CONTACT_EPS = 0.3; // contato já encostado (m)
      const SNAP_DIST = 0.55; // distância de atração do encaixe (m)

      /** Melhor encaixe para a parede `idx` na posição (nx, nz). */
      const findSnap = (
        idx: number,
        nx: number,
        nz: number,
      ): { dx: number; dz: number; label: string; targetId: number } | null => {
        const D: PlacedWall = { ...live[idx]!, px: nx, pz: nz };
        const ed = endsOf(D);
        let best: {
          dist: number;
          dx: number;
          dz: number;
          label: string;
          targetId: number;
        } | null = null;
        const consider = (
          dist: number,
          dx: number,
          dz: number,
          label: string,
          targetId: number,
        ) => {
          if (!best || dist < best.dist) best = { dist, dx, dz, label, targetId };
        };
        live.forEach((W, wi) => {
          if (wi === idx) return;
          const ew = endsOf(W);
          // Ponta com ponta → união em L.
          for (const di of [0, 1] as EndIdx[]) {
            for (const wj of [0, 1] as EndIdx[]) {
              const d = Math.hypot(ed[di].x - ew[wj].x, ed[di].z - ew[wj].z);
              if (d <= SNAP_DIST) {
                consider(
                  d,
                  ew[wj].x - ed[di].x,
                  ew[wj].z - ed[di].z,
                  `União em L com ${W.wall.nome}`,
                  W.wall.id,
                );
              }
            }
          }
          // Ponta da arrastada no meio da outra → união em T.
          for (const di of [0, 1] as EndIdx[]) {
            const pr = projectOnWall(ed[di], W);
            if (pr.dist <= SNAP_DIST && pr.t > 0.02 && pr.t < 0.98) {
              const posCm = Math.round(pr.t * W.wall.comprimentoM * 100);
              if (posCm > 20 && posCm < W.wall.comprimentoM * 100 - 20) {
                consider(
                  pr.dist,
                  pr.x - ed[di].x,
                  pr.z - ed[di].z,
                  `União em T com ${W.wall.nome}`,
                  W.wall.id,
                );
              }
            }
          }
          // Ponta da outra no meio da arrastada → união em T (invertida).
          for (const wj of [0, 1] as EndIdx[]) {
            const pr = projectOnWall(ew[wj], D);
            if (pr.dist <= SNAP_DIST && pr.t > 0.02 && pr.t < 0.98) {
              const posCm = Math.round(pr.t * D.wall.comprimentoM * 100);
              if (posCm > 20 && posCm < D.wall.comprimentoM * 100 - 20) {
                consider(
                  pr.dist,
                  ew[wj].x - pr.x,
                  ew[wj].z - pr.z,
                  `União em T com ${W.wall.nome}`,
                  W.wall.id,
                );
              }
            }
          }
        });
        if (!best) return null;
        const b: { dx: number; dz: number; label: string; targetId: number } = best;
        return { dx: b.dx, dz: b.dz, label: b.label, targetId: b.targetId };
      };

      /** Encontro no meio válido? (fora de vãos e de pilares manuais). */
      const midValid = (w: WallInput, posCm: number): boolean => {
        const lenCm = w.comprimentoM * 100;
        if (posCm <= 0 || posCm >= lenCm) return false;
        if (!w.divisa) {
          for (const o of w.vaos) {
            if (posCm > o.posCm && posCm < o.posCm + o.larguraCm) return false;
          }
        }
        for (const p of w.pilares) {
          if (Math.abs(p.posCm - posCm) < 1) return false;
        }
        return true;
      };

      /**
       * Monta as atualizações a salvar comparando os contatos de antes
       * (`placed`) com os de agora (`live`) para a parede mexida e as
       * paredes que tinham ou passaram a ter contato com ela.
       */
      const buildUpdates = (movedIdx: number): WallLayoutUpdate[] => {
        const oldC = allContacts(placed, CONTACT_EPS);
        const newC = allContacts(live, CONTACT_EPS);
        const involved = new Set<number>([movedIdx]);
        const collect = (
          map: Map<string, Contact & { i: number; j: number }>,
        ) => {
          for (const c of map.values()) {
            if (c.i === movedIdx || c.j === movedIdx) {
              involved.add(c.i);
              involved.add(c.j);
            }
            if (c.kind === "T" && (c.endWall === movedIdx || c.midWall === movedIdx)) {
              involved.add(c.endWall);
              involved.add(c.midWall);
            }
          }
        };
        collect(oldC);
        collect(newC);

        const endFrom = (
          map: Map<string, Contact & { i: number; j: number }>,
          idx: number,
          end: EndIdx,
        ): ConnType | null => {
          for (const c of map.values()) {
            if (c.kind === "L") {
              if (c.i === idx && c.aEnd === end) return "L";
              if (c.j === idx && c.bEnd === end) return "L";
            } else if (c.endWall === idx && c.end === end) {
              return "T";
            }
          }
          return null;
        };
        const midsFrom = (
          map: Map<string, Contact & { i: number; j: number }>,
          idx: number,
        ): number[] => {
          const out: number[] = [];
          for (const c of map.values()) {
            if (c.kind === "T" && c.midWall === idx) out.push(c.midPosCm);
          }
          return out;
        };

        const updates: WallLayoutUpdate[] = [];
        for (const idx of involved) {
          const p = live[idx]!;
          const w = p.wall;
          const isMoved = idx === movedIdx;
          const oldStart = endFrom(oldC, idx, 0);
          const oldEnd = endFrom(oldC, idx, 1);
          const newStart = endFrom(newC, idx, 0);
          const newEnd = endFrom(newC, idx, 1);
          // Ponta da parede mexida: segue a geometria (sem contato = livre).
          // Ponta das demais: só muda se o contato com a mexida mudou.
          const startConn: ConnType = isMoved
            ? (newStart ?? "livre")
            : newStart !== oldStart
              ? (newStart ?? "livre")
              : w.inicioTipo;
          const endConn: ConnType = isMoved
            ? (newEnd ?? "livre")
            : newEnd !== oldEnd
              ? (newEnd ?? "livre")
              : w.fimTipo;
          // Encontros no meio: entram os novos contatos em T e saem os
          // que existiam pela geometria antiga e sumiram; os encontros
          // cadastrados à mão (sem parede encostada) ficam como estão.
          const oldMids = midsFrom(oldC, idx);
          const newMids = midsFrom(newC, idx);
          let midConns = w.encontrosMeio.filter((pos) => {
            const wasGeo = oldMids.some((o) => Math.abs(o - pos) < 15);
            const stillGeo = newMids.some((n) => Math.abs(n - pos) < 15);
            return !(wasGeo && !stillGeo);
          });
          for (const pos of newMids) {
            if (midConns.some((m) => Math.abs(m - pos) < 15)) continue;
            if (!midValid(w, pos)) continue;
            midConns = [...midConns, pos];
          }
          midConns.sort((a, b) => a - b);
          const changed =
            isMoved ||
            startConn !== w.inicioTipo ||
            endConn !== w.fimTipo ||
            midConns.length !== w.encontrosMeio.length ||
            midConns.some((m, k) => m !== w.encontrosMeio[k]);
          if (!changed) continue;
          updates.push({
            wallId: w.id,
            geom: geomOf(p, meta),
            startConn,
            endConn,
            midConns,
          });
        }
        return updates;
      };

      /** Texto das uniões formadas/desfeitas com a parede mexida. */
      const unionNotice = (movedIdx: number): string | null => {
        const oldC = allContacts(placed, CONTACT_EPS);
        const newC = allContacts(live, CONTACT_EPS);
        const name = (idx: number) => live[idx]!.wall.nome;
        const parts: string[] = [];
        for (const [key, c] of newC) {
          if (oldC.has(key)) continue;
          if (c.i !== movedIdx && c.j !== movedIdx) continue;
          if (c.kind === "L") {
            parts.push(`União em L registrada: ${name(c.i)} + ${name(c.j)}`);
          } else {
            parts.push(
              `União em T registrada: ${name(c.endWall)} + ${name(c.midWall)}`,
            );
          }
        }
        for (const [key, c] of oldC) {
          if (newC.has(key)) continue;
          if (c.i !== movedIdx && c.j !== movedIdx) continue;
          if (c.kind === "L") {
            parts.push(`União em L desfeita: ${name(c.i)} + ${name(c.j)}`);
          } else {
            parts.push(
              `União em T desfeita: ${name(c.endWall)} + ${name(c.midWall)}`,
            );
          }
        }
        return parts.length > 0 ? parts.join(" · ") : null;
      };

      /** Salva a posição atual de `live` (após arrastar ou girar). */
      const persistMove = async (movedIdx: number) => {
        const save = cbRef.current.onSaveLayout;
        if (!save) return;
        const updates = buildUpdates(movedIdx);
        if (updates.length === 0) return;
        const note = unionNotice(movedIdx);
        setSaving(true);
        const ok = await save(updates).catch(() => false);
        setSaving(false);
        if (ok) {
          setNotice(
            note ??
              `Posição de ${live[movedIdx]!.wall.nome} salva no projeto.`,
          );
        } else {
          // Não salvou: volta o grupo para a posição registrada.
          const orig = placed[movedIdx]!;
          live[movedIdx] = { ...orig };
          const g = groups.get(orig.wall.id);
          if (g) {
            g.position.set(orig.px, 0, orig.pz);
            g.rotation.y = -orig.angle;
          }
          setNotice(
            "Não foi possível salvar a nova posição. A parede voltou ao lugar salvo.",
          );
        }
      };

      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hitPoint = new THREE.Vector3();
      let drag: {
        idx: number;
        wallId: number;
        offX: number;
        offZ: number;
        moved: boolean;
      } | null = null;

      const pointerNDC = (e: PointerEvent) => {
        const rect = renderer!.domElement.getBoundingClientRect();
        ndc.set(
          ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
        );
      };
      const groundHit = (e: PointerEvent): { x: number; z: number } | null => {
        pointerNDC(e);
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.ray.intersectPlane(groundPlane, hitPoint);
        return hit ? { x: hit.x, z: hit.z } : null;
      };
      const pickWall = (e: PointerEvent): number | null => {
        pointerNDC(e);
        raycaster.setFromCamera(ndc, camera);
        const objs: THREE.Object3D[] = [];
        for (const g of groups.values()) objs.push(g);
        const hits = raycaster.intersectObjects(objs, true);
        for (const h of hits) {
          let o: THREE.Object3D | null = h.object;
          while (o) {
            if (typeof o.userData.wallId === "number") return o.userData.wallId;
            o = o.parent;
          }
        }
        return null;
      };

      const onPointerDown = (e: PointerEvent) => {
        if (!cbRef.current.moveMode) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const wallId = pickWall(e);
        if (wallId == null) return;
        const idx = live.findIndex((p) => p.wall.id === wallId);
        if (idx < 0) return;
        const hit = groundHit(e);
        if (!hit) return;
        drag = {
          idx,
          wallId,
          offX: live[idx]!.px - hit.x,
          offZ: live[idx]!.pz - hit.z,
          moved: false,
        };
        controls.enabled = false;
        controls.autoRotate = false;
        renderer!.domElement.setPointerCapture(e.pointerId);
        setSelectedId(wallId);
        setNotice(null);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!drag) return;
        const hit = groundHit(e);
        if (!hit) return;
        const nx = hit.x + drag.offX;
        const nz = hit.z + drag.offZ;
        const snap = findSnap(drag.idx, nx, nz);
        const fx = nx + (snap?.dx ?? 0);
        const fz = nz + (snap?.dz ?? 0);
        if (
          Math.abs(fx - live[drag.idx]!.px) > 0.001 ||
          Math.abs(fz - live[drag.idx]!.pz) > 0.001
        ) {
          drag.moved = true;
        }
        live[drag.idx] = { ...live[drag.idx]!, px: fx, pz: fz };
        const g = groups.get(drag.wallId);
        if (g) g.position.set(fx, 0, fz);
        setSnapLabel(snap ? `Soltar para unir: ${snap.label}` : null);
        setBox(snap?.targetId ?? null, 0x39c98a);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (!drag) return;
        const finished = drag;
        drag = null;
        setSnapLabel(null);
        setBox(null, null);
        if (cbRef.current.moveMode) controls.enabled = false;
        else controls.enabled = true;
        controls.autoRotate = cbRef.current.moveMode
          ? false
          : autoRotateRef.current;
        if (finished.moved) void persistMove(finished.idx);
      };
      const dom = renderer.domElement;
      dom.addEventListener("pointerdown", onPointerDown);
      dom.addEventListener("pointermove", onPointerMove);
      dom.addEventListener("pointerup", onPointerUp);
      dom.addEventListener("pointercancel", onPointerUp);

      apiRef.current = {
        focusWall: (index) => {
          if (index == null) {
            flyTo(homePos.clone(), homeTarget.clone());
            return;
          }
          const p = placed[index];
          if (!p) return;
          const cos = Math.cos(p.angle);
          const sin = Math.sin(p.angle);
          const lx = p.wall.comprimentoM / 2;
          const center = new THREE.Vector3(
            p.px + lx * cos,
            p.mod.alturaRealM / 2,
            p.pz + lx * sin,
          );
          const dist = Math.max(p.wall.comprimentoM, p.mod.alturaRealM) * 1.15 + 2.5;
          const dir = camera.position.clone().sub(controls.target);
          dir.y = Math.abs(dir.y) < 0.2 ? 0.6 : dir.y;
          dir.normalize().multiplyScalar(dist);
          flyTo(center.clone().add(dir), center);
        },
        setView: (view) => {
          const dist = radius * 2.1;
          if (view === "topo") {
            flyTo(
              new THREE.Vector3(homeTarget.x, dist, homeTarget.z + 0.01),
              homeTarget.clone(),
            );
          } else if (view === "frente") {
            flyTo(
              new THREE.Vector3(homeTarget.x, maxH * 0.45, dist),
              new THREE.Vector3(homeTarget.x, maxH * 0.4, homeTarget.z),
            );
          } else {
            flyTo(homePos.clone(), homeTarget.clone());
          }
        },
        setAutoRotate: (on) => {
          controls.autoRotate = on;
        },
        setMoveMode: (on) => {
          controls.enabled = !on;
          controls.autoRotate = on ? false : autoRotateRef.current;
          if (on) {
            const sel = cbRef.current.selectedId;
            if (sel != null) setBox(sel, 0xf2bd55);
          }
        },
        highlight: (wallId) => {
          setBox(wallId, 0xf2bd55);
        },
        rotateSelected: (deltaDeg) => {
          const sel = cbRef.current.selectedId;
          if (sel == null) return;
          const idx = live.findIndex((p) => p.wall.id === sel);
          if (idx < 0) return;
          const p = live[idx]!;
          const delta = (deltaDeg * Math.PI) / 180;
          const cxm = p.px + (Math.cos(p.angle) * p.wall.comprimentoM) / 2;
          const czm = p.pz + (Math.sin(p.angle) * p.wall.comprimentoM) / 2;
          const na = p.angle + delta;
          const npx = cxm - (Math.cos(na) * p.wall.comprimentoM) / 2;
          const npz = czm - (Math.sin(na) * p.wall.comprimentoM) / 2;
          const snap = findSnap(idx, npx, npz);
          const fx = npx + (snap?.dx ?? 0);
          const fz = npz + (snap?.dz ?? 0);
          live[idx] = { ...p, px: fx, pz: fz, angle: na };
          const g = groups.get(sel);
          if (g) {
            g.position.set(fx, 0, fz);
            g.rotation.y = -na;
          }
          if (snap) setNotice(`Encaixe: ${snap.label}`);
          void persistMove(idx);
        },
      };
      controls.autoRotate = cbRef.current.moveMode ? false : autoRotate;
      if (cbRef.current.moveMode) controls.enabled = false;
      const selNow = cbRef.current.selectedId;
      if (selNow != null) setBox(selNow, 0xf2bd55);

      const resize = () => {
        if (!renderer || disposed) return;
        const w = Math.max(1, mount.clientWidth);
        const h = Math.max(1, mount.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(mount);

      const loop = () => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        try {
          if (anim.active) {
            anim.t = Math.min(1, anim.t + 1 / 45);
            const k = 1 - Math.pow(1 - anim.t, 3);
            camera.position.lerpVectors(anim.fromPos, anim.toPos, k);
            controls.target.lerpVectors(anim.fromTg, anim.toTg, k);
            if (anim.t >= 1) anim.active = false;
          }
          controls.update();
          renderer?.render(scene, camera);
        } catch {
          /* um quadro perdido não derruba a vista */
        }
      };
      loop();

      return () => {
        disposed = true;
        camRef.current = {
          pos: camera.position.clone(),
          tgt: controls.target.clone(),
        };
        window.removeEventListener("error", onWindowError);
        cancelAnimationFrame(raf);
        ro.disconnect();
        dom.removeEventListener("pointerdown", onPointerDown);
        dom.removeEventListener("pointermove", onPointerMove);
        dom.removeEventListener("pointerup", onPointerUp);
        dom.removeEventListener("pointercancel", onPointerUp);
        controls.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.InstancedMesh) obj.dispose();
        });
        boxGeo.dispose();
        cylGeo.dispose();
        hlGeo.dispose();
        for (const m of materials.values()) m.dispose();
        for (const box of hlBoxes.values()) {
          (box.material as THREE.Material).dispose();
        }
        pilarMat.dispose();
        grauteMat.dispose();
        fundMat.dispose();
        glassMat.dispose();
        doorMat.dispose();
        gridMat.dispose();
        renderer?.dispose();
        if (renderer && mount.contains(renderer.domElement)) {
          mount.removeChild(renderer.domElement);
        }
        apiRef.current = null;
      };
    } catch (err) {
      window.removeEventListener("error", onWindowError);
      setError(
        "Não foi possível iniciar a vista 3D neste aparelho. Confira se o navegador aceita WebGL e tente de novo.",
      );
      return () => {
        window.removeEventListener("error", onWindowError);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  // Liga/desliga o giro automático sem reconstruir a cena.
  useEffect(() => {
    if (!moveMode) apiRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate, signature, moveMode]);

  // Modo de mover paredes: liga/desliga os controles de órbita.
  useEffect(() => {
    apiRef.current?.setMoveMode(moveMode);
    if (!moveMode) {
      setSnapLabel(null);
    }
  }, [moveMode, signature]);

  // Destaque da parede selecionada.
  useEffect(() => {
    apiRef.current?.highlight(selectedId);
  }, [selectedId, signature]);

  const chipCls = (active: boolean) =>
    active
      ? "rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white"
      : "rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold";

  const selectedWall = placed.find((p) => p.wall.id === selectedId) ?? null;

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[#0b1220]">
        <div
          ref={mountRef}
          className="w-full touch-none"
          style={{ height: "min(72vh, 640px)", minHeight: 380 }}
          role="img"
          aria-label="Construção em 3D montada com as paredes moduladas do projeto: arraste para girar, use a pinça ou a roda do mouse para aproximar; no modo mover paredes, arraste uma parede pelo chão para posicioná-la"
        />
        {error && (
          <div className="absolute inset-x-3 top-3 rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">
            {error}
          </div>
        )}
        {snapLabel && (
          <div className="absolute inset-x-0 top-3 flex justify-center">
            <span className="rounded-md bg-[#14532d]/90 px-3 py-1.5 text-sm font-semibold text-[#bbf7d0]">
              {snapLabel}
            </span>
          </div>
        )}
        {notice && !snapLabel && (
          <div className="absolute inset-x-0 top-3 flex justify-center px-3">
            <span className="rounded-md bg-black/65 px-3 py-1.5 text-center text-sm text-[#cfe2ff]">
              {notice}
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-2">
          <span className="rounded-md bg-black/55 px-2.5 py-1 text-xs text-[#cfe2ff]">
            {moveMode
              ? "Toque numa parede e arraste pelo chão · encoste a ponta noutra parede para unir em L ou em T"
              : "Arraste para girar · pinça ou roda do mouse para aproximar · dois dedos ou botão direito para deslocar"}
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={chipCls(moveMode)}
          aria-pressed={moveMode}
          onClick={() => setMoveMode((v) => !v)}
        >
          {moveMode ? "Mover paredes: ligado" : "Mover paredes"}
        </button>
        <button
          type="button"
          className={chipCls(false)}
          onClick={() => apiRef.current?.setView("persp")}
        >
          Vista geral
        </button>
        <button
          type="button"
          className={chipCls(false)}
          onClick={() => apiRef.current?.setView("topo")}
        >
          Vista de cima
        </button>
        <button
          type="button"
          className={chipCls(false)}
          onClick={() => apiRef.current?.setView("frente")}
        >
          Vista da frente
        </button>
        <button
          type="button"
          className={chipCls(autoRotate && !moveMode)}
          aria-pressed={autoRotate}
          disabled={moveMode}
          onClick={() => setAutoRotateState((v) => !v)}
        >
          {autoRotate ? "Girando: ligado" : "Girar automaticamente"}
        </button>
      </div>

      {moveMode && (
        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2.5">
          {selectedWall ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm">
                Parede selecionada: <strong>{selectedWall.wall.nome}</strong>
              </span>
              <button
                type="button"
                className={chipCls(false)}
                aria-label={`Girar ${selectedWall.wall.nome} 15 graus para a esquerda`}
                onClick={() => apiRef.current?.rotateSelected(-15)}
              >
                Girar −15°
              </button>
              <button
                type="button"
                className={chipCls(false)}
                aria-label={`Girar ${selectedWall.wall.nome} 15 graus para a direita`}
                onClick={() => apiRef.current?.rotateSelected(15)}
              >
                Girar +15°
              </button>
              <button
                type="button"
                className={chipCls(false)}
                aria-label={`Girar ${selectedWall.wall.nome} 90 graus`}
                onClick={() => apiRef.current?.rotateSelected(90)}
              >
                Girar 90°
              </button>
              {saving && (
                <span className="text-sm text-[var(--dim)]">Salvando…</span>
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--dim)]">
              Toque numa parede para selecioná-la e arraste pelo chão até o
              lugar desejado. Ao soltar, a posição fica salva no projeto.
              Encostando a ponta numa outra parede, as duas se unem: ponta
              com ponta forma a união em L; ponta no meio da outra forma a
              união em T — e a união entra na amarração da modulação.
            </p>
          )}
        </div>
      )}

      {placed.length > 1 && (
        <div className="mt-3">
          <span className="mb-1.5 block text-xs text-[var(--dim)]">
            Aproximar de uma parede:
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={chipCls(focused === null)}
              onClick={() => {
                setFocused(null);
                apiRef.current?.focusWall(null);
              }}
            >
              Construção inteira
            </button>
            {placed.map((p, i) => (
              <button
                key={p.wall.id}
                type="button"
                className={chipCls(focused === i)}
                onClick={() => {
                  setFocused(i);
                  setSelectedId(p.wall.id);
                  apiRef.current?.focusWall(i);
                }}
              >
                {p.wall.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      {unions.length > 0 && (
        <div className="mt-3">
          <span className="mb-1.5 block text-xs text-[var(--dim)]">
            Uniões entre as paredes (valem para a amarração da modulação):
          </span>
          <div className="flex flex-wrap gap-2">
            {unions.map((u, i) => (
              <span
                key={i}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-sm"
              >
                {u.a} + {u.b} —{" "}
                <strong>União em {u.kind}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="mt-3 text-sm text-[var(--dim)]">
        Construção montada com as {placed.length}{" "}
        {placed.length === 1 ? "parede modulada" : "paredes moduladas"} do
        projeto — {totalPecas} peças no total, fiada por fiada, com
        amarrações, canaletas, portas, janelas, graute e pilares.
        {geoms.size > 0
          ? " As paredes com posição salva entram no lugar e no ângulo salvos; as demais ficam enfileiradas ao lado."
          : " Sem posição salva, as paredes ficam enfileiradas, uma ao lado da outra — ligue “Mover paredes” e arraste cada uma para o lugar dela."}{" "}
        As cores são as mesmas da elevação: azul = bloco inteiro, verde =
        meio bloco, vermelho = amarração e graute, âmbar = canaleta,
        laranja = compensador, violeta = bloco pilar.
      </p>
    </div>
  );
}
