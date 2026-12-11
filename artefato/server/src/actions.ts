// Actions do Construção Rápido: login simples, projetos salvos por usuário,
// paredes cadastradas e a planta importada (blob).
//
// Login: usuário e senha. A primeira conta criada vira administradora;
// as demais são usuários comuns. A senha nunca é guardada em texto puro
// (scrypt com salt individual). A sessão é um token aleatório que o
// cliente guarda e envia em cada chamada.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

// ---------------------------------------------------------------------------
// Helpers de autenticação (Web Crypto: SHA-256 iterado com salt individual)
// ---------------------------------------------------------------------------

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  let data = enc.encode(`${salt}:${password}`);
  for (let i = 0; i < 6000; i++) {
    data = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", data));
  }
  return Array.from(data, (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function requireUser(ctx: Ctx, token: string) {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select({ user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(eq(schema.sessions.token, token))
    .limit(1);
  const row = rows[0];
  if (!row) throw new Error("Sessão expirada. Entre novamente.");
  return row.user;
}

async function createSession(ctx: Ctx, userId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  const token = randomHex(32);
  await db.insert(schema.sessions).values({ token, userId });
  return token;
}

const authResponse = z.object({
  token: z.string(),
  username: z.string(),
  role: z.enum(["admin", "user"]),
});

// ---------------------------------------------------------------------------
// Schemas compartilhados
// ---------------------------------------------------------------------------

const connType = z.enum(["livre", "L", "T"]);

const openingSchema = z.object({
  tipo: z.enum(["porta", "janela"]),
  larguraCm: z.number().min(10).max(1000),
  alturaCm: z.number().min(10).max(1000),
  peitorilCm: z.number().min(0).max(1000),
  posCm: z.number().min(0).max(100000),
});

// Encontro em T no meio da parede: outra parede chega no meio desta.
// Só a posição importa — a amarração é sempre em T (regra do catálogo).
const midConnSchema = z.object({
  posCm: z.number().min(1).max(100000),
});

// Bloco pilar colocado manualmente: o usuário escolhe o ponto da
// parede (posição em cm a partir do início — 0 é o início da parede,
// para o muro já começar com um pilar) onde entra um pilar, e a
// altura desse pilar: a altura da parede ("parede") ou uma altura
// própria, informada em metros ("metros") ou em número de fiadas
// ("fiadas") — pode ser maior que a altura da parede (ex.: mini
// muro de 1 m com pilares mais altos, como numa varanda). Os campos
// de altura têm default para os cadastros antigos, que só guardavam
// a posição, continuarem lendo normalmente.
const pilarSchema = z.object({
  posCm: z.number().min(0).max(100000),
  alturaModo: z.enum(["parede", "metros", "fiadas"]).default("parede"),
  alturaValor: z.number().min(0).max(10000).nullable().default(null),
});

// Modelo do bloco pilar da parede (espessura × altura × comprimento:
// 19 × 19 × 19, 19 × 19 × 29 ou 19 × 19 × 39 cm).
const pilarModelSchema = z.enum(["19x19", "19x29", "19x39"]);

const geomSchema = z
  .object({
    x1: z.number().min(0).max(1),
    y1: z.number().min(0).max(1),
    x2: z.number().min(0).max(1),
    y2: z.number().min(0).max(1),
  })
  .nullable();

const wallInput = z.object({
  name: z.string().trim().min(1).max(80),
  lengthM: z.number().min(0.1).max(200),
  heightM: z.number().min(0.2).max(30).nullable(),
  openingsArea: z.number().min(0).max(1000),
  boundary: z.boolean(),
  startConn: connType,
  endConn: connType,
  openings: z.array(openingSchema).max(30),
  midConns: z.array(midConnSchema).max(20),
  pilares: z.array(pilarSchema).max(20),
  pilarModel: pilarModelSchema,
  // Pilares automáticos: um a cada X m ao longo da parede (muros).
  pilarSpacingM: z.number().min(0.5).max(100).nullable(),
  // Altura dos pilares do espaçamento: a da parede ou uma altura
  // própria para todos eles, em metros ou em fiadas — igual à dos
  // pilares manuais, podendo passar da altura da parede. Os campos
  // têm default para os cadastros antigos continuarem lendo.
  pilarSpacingAlturaModo: z
    .enum(["parede", "metros", "fiadas"])
    .default("parede"),
  pilarSpacingAlturaValor: z
    .number()
    .min(0)
    .max(10000)
    .nullable()
    .default(null),
  geom: geomSchema,
});

const wallOut = z.object({
  id: z.number(),
  name: z.string(),
  lengthM: z.number(),
  heightM: z.number().nullable(),
  openingsArea: z.number(),
  boundary: z.boolean(),
  startConn: connType,
  endConn: connType,
  openings: z.array(openingSchema),
  midConns: z.array(midConnSchema),
  pilares: z.array(pilarSchema),
  pilarModel: pilarModelSchema,
  pilarSpacingM: z.number().nullable(),
  pilarSpacingAlturaModo: z.enum(["parede", "metros", "fiadas"]),
  pilarSpacingAlturaValor: z.number().nullable(),
  geom: geomSchema,
});

type WallRow = typeof schema.walls.$inferSelect;

function wallToOut(row: WallRow): z.infer<typeof wallOut> {
  let openings: z.infer<typeof openingSchema>[] = [];
  try {
    const parsed = z.array(openingSchema).safeParse(JSON.parse(row.openingsJson));
    if (parsed.success) openings = parsed.data;
  } catch {
    openings = [];
  }
  let midConns: z.infer<typeof midConnSchema>[] = [];
  try {
    const parsed = z.array(midConnSchema).safeParse(JSON.parse(row.midConnsJson));
    if (parsed.success) midConns = parsed.data;
  } catch {
    midConns = [];
  }
  let pilares: z.infer<typeof pilarSchema>[] = [];
  try {
    const parsed = z.array(pilarSchema).safeParse(JSON.parse(row.pilaresJson));
    if (parsed.success) pilares = parsed.data;
  } catch {
    pilares = [];
  }
  let geom: z.infer<typeof geomSchema> = null;
  if (row.geomJson) {
    try {
      const parsed = geomSchema.safeParse(JSON.parse(row.geomJson));
      if (parsed.success) geom = parsed.data;
    } catch {
      geom = null;
    }
  }
  return {
    id: row.id,
    name: row.name,
    lengthM: row.lengthM,
    heightM: row.heightM,
    openingsArea: row.openingsArea,
    boundary: row.boundary === 1,
    startConn: row.startConn,
    endConn: row.endConn,
    openings,
    midConns,
    pilares,
    pilarModel: row.pilarModel,
    pilarSpacingM: row.pilarSpacingM,
    pilarSpacingAlturaModo: row.pilarSpacingAlturaModo,
    pilarSpacingAlturaValor: row.pilarSpacingAlturaValor,
    geom,
  };
}

const projectOut = z.object({
  id: z.number(),
  name: z.string(),
  family: z.enum(["39", "29", "custom"]),
  line: z.enum(["19", "14", "9"]),
  blockL: z.number(),
  blockH: z.number(),
  blockT: z.number(),
  joint: z.number(),
  wallHeight: z.number(),
  waste: z.number(),
  hasPlan: z.boolean(),
  planMime: z.string().nullable(),
  planName: z.string().nullable(),
  updatedAt: z.string(),
});

type ProjectRow = typeof schema.projects.$inferSelect;

function projectToOut(row: ProjectRow): z.infer<typeof projectOut> {
  return {
    id: row.id,
    name: row.name,
    family: row.family,
    line: row.line,
    blockL: row.blockL,
    blockH: row.blockH,
    blockT: row.blockT,
    joint: row.joint,
    wallHeight: row.wallHeight,
    waste: row.waste,
    hasPlan: row.planBlobKey != null,
    planMime: row.planMime,
    planName: row.planName,
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function requireProject(ctx: Ctx, userId: number, projectId: number) {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.projects)
    .where(
      and(eq(schema.projects.id, projectId), eq(schema.projects.userId, userId)),
    )
    .limit(1);
  const row = rows[0];
  if (!row) throw new Error("Projeto não encontrado.");
  return row;
}

function assertWallRules(input: z.infer<typeof wallInput>) {
  if (input.boundary && input.openings.length > 0) {
    throw new Error(
      "Parede de divisa não pode ter porta nem janela. Remova os vãos ou desmarque a divisa.",
    );
  }
  const wallCm = input.lengthM * 100;
  for (const o of input.openings) {
    if (o.posCm + o.larguraCm > wallCm + 0.5) {
      throw new Error(
        "Um vão ultrapassa o fim da parede. Confira a posição e a largura dos vãos.",
      );
    }
  }
  for (const m of input.midConns) {
    if (m.posCm <= 0 || m.posCm >= wallCm) {
      throw new Error(
        "Um encontro no meio da parede está fora dela. Confira a posição do encontro (em cm, a partir do início da parede).",
      );
    }
    for (const o of input.openings) {
      if (m.posCm > o.posCm && m.posCm < o.posCm + o.larguraCm) {
        throw new Error(
          "Um encontro no meio da parede cai dentro de uma porta ou janela. Mova o encontro ou o vão.",
        );
      }
    }
  }
  // Comprimento (cm) que a coluna de cada modelo de bloco pilar
  // ocupa ao longo da parede — usado para conferir se a coluna cai
  // dentro de um vão.
  const pilarLenPorModelo: Record<string, number> = {
    "19x19": 19,
    "19x29": 29,
    "19x39": 39,
  };
  for (const p of input.pilares) {
    // Posição 0 é o início da parede (o muro começa com o pilar) e a
    // posição igual ao comprimento é o fim da parede: os dois valem.
    if (p.posCm < 0 || p.posCm > wallCm + 0.5) {
      throw new Error(
        "Um bloco pilar manual está fora da parede. Confira a posição do pilar (em cm, a partir do início da parede — 0 é o início).",
      );
    }
    if (p.alturaModo === "metros") {
      if (p.alturaValor == null || p.alturaValor < 0.2 || p.alturaValor > 30) {
        throw new Error(
          "A altura do pilar em metros vai de 0,20 m a 30 m. Confira o valor informado.",
        );
      }
    }
    if (p.alturaModo === "fiadas") {
      if (
        p.alturaValor == null ||
        p.alturaValor < 1 ||
        p.alturaValor > 500 ||
        Math.abs(p.alturaValor - Math.round(p.alturaValor)) > 0.001
      ) {
        throw new Error(
          "A altura do pilar em fiadas é um número inteiro de 1 a 500 fiadas. Confira o valor informado.",
        );
      }
    }
    // A coluna do pilar (o trecho que ela ocupa na parede) não pode
    // cair dentro de uma porta ou janela.
    const half = (pilarLenPorModelo[input.pilarModel] ?? 39) / 2;
    const zx0 = Math.max(0, p.posCm - half);
    const zx1 = Math.min(wallCm, p.posCm + half);
    for (const o of input.openings) {
      if (zx0 < o.posCm + o.larguraCm - 0.5 && zx1 > o.posCm + 0.5) {
        throw new Error(
          "A coluna de um bloco pilar cai dentro de uma porta ou janela. Mova o pilar ou o vão.",
        );
      }
    }
    // Nos encontros em T no meio da parede o bloco pilar já entra
    // sozinho; um pilar manual no mesmo ponto contaria duas vezes.
    for (const m of input.midConns) {
      if (Math.abs(m.posCm - p.posCm) < 1) {
        throw new Error(
          "Já existe bloco pilar no encontro em T deste ponto. Remova o pilar manual ou mova a posição.",
        );
      }
    }
  }
  // Altura própria dos pilares do espaçamento: as mesmas regras da
  // altura dos pilares manuais (metros de 0,20 m a 30 m; fiadas
  // inteiras de 1 a 500), podendo passar da altura da parede.
  if (input.pilarSpacingAlturaModo === "metros") {
    const v = input.pilarSpacingAlturaValor;
    if (v == null || v < 0.2 || v > 30) {
      throw new Error(
        "A altura dos pilares do espaçamento em metros vai de 0,20 m a 30 m. Confira o valor informado.",
      );
    }
  }
  if (input.pilarSpacingAlturaModo === "fiadas") {
    const v = input.pilarSpacingAlturaValor;
    if (
      v == null ||
      v < 1 ||
      v > 500 ||
      Math.abs(v - Math.round(v)) > 0.001
    ) {
      throw new Error(
        "A altura dos pilares do espaçamento em fiadas é um número inteiro de 1 a 500 fiadas. Confira o valor informado.",
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export const Actions = {
  register: defineAction({
    description:
      "Cria uma conta com usuário e senha; a primeira conta do app vira administradora. Retorna o token de sessão.",
    request: z.object({
      username: z.string().trim().min(3).max(40),
      password: z.string().min(4).max(100),
    }),
    response: authResponse,
    async handler(ctx, args): Promise<z.infer<typeof authResponse>> {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.username, args.username))
        .limit(1);
      if (existing[0]) {
        throw new Error("Este usuário já existe. Tente entrar ou escolha outro nome.");
      }
      const all = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
      const role = all.length === 0 ? "admin" : "user";
      const salt = randomHex(16);
      const inserted = await db
        .insert(schema.users)
        .values({
          username: args.username,
          passHash: await hashPassword(args.password, salt),
          salt,
          role,
        })
        .returning({ id: schema.users.id });
      const user = inserted[0];
      if (!user) throw new Error("Não foi possível criar a conta.");
      const token = await createSession(ctx, user.id);
      return { token, username: args.username, role };
    },
  }),

  login: defineAction({
    description: "Entra com usuário e senha e retorna o token de sessão.",
    request: z.object({
      username: z.string().trim().min(1).max(40),
      password: z.string().min(1).max(100),
    }),
    response: authResponse,
    async handler(ctx, args): Promise<z.infer<typeof authResponse>> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.username, args.username))
        .limit(1);
      const user = rows[0];
      if (!user) throw new Error("Usuário ou senha incorretos.");
      const candidate = await hashPassword(args.password, user.salt);
      if (!safeEqual(candidate, user.passHash)) {
        throw new Error("Usuário ou senha incorretos.");
      }
      const token = await createSession(ctx, user.id);
      return { token, username: user.username, role: user.role };
    },
  }),

  logout: defineAction({
    description: "Encerra a sessão atual.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.sessions).where(eq(schema.sessions.token, args.token));
      return { ok: true };
    },
  }),

  me: defineAction({
    description: "Retorna o usuário da sessão atual, ou null se o token não for válido.",
    request: z.object({ token: z.string() }),
    response: z.object({
      user: z
        .object({ username: z.string(), role: z.enum(["admin", "user"]) })
        .nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      if (!args.token) return { user: null };
      const rows = await db
        .select({ user: schema.users })
        .from(schema.sessions)
        .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
        .where(eq(schema.sessions.token, args.token))
        .limit(1);
      const row = rows[0];
      if (!row) return { user: null };
      return { user: { username: row.user.username, role: row.user.role } };
    },
  }),

  listProjects: defineAction({
    description: "Lista os projetos salvos do usuário, do mais recente para o mais antigo.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({ projects: z.array(projectOut) }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.userId, user.id))
        .orderBy(desc(schema.projects.updatedAt));
      return { projects: rows.map(projectToOut) };
    },
  }),

  createProject: defineAction({
    description: "Cria um projeto de modulação vazio para o usuário.",
    request: z.object({
      token: z.string().min(1),
      name: z.string().trim().min(1).max(80),
    }),
    response: z.object({ project: projectOut }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.projects)
        .values({ userId: user.id, name: args.name })
        .returning();
      const row = inserted[0];
      if (!row) throw new Error("Não foi possível criar o projeto.");
      ctx.invalidateQueries();
      return { project: projectToOut(row) };
    },
  }),

  updateProject: defineAction({
    description:
      "Atualiza nome e parâmetros do projeto: família do bloco (39, 29 ou personalizado), linha do catálogo (19, 14 ou 9 cm de espessura), dimensões do bloco, junta, altura geral da parede e perda.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
      name: z.string().trim().min(1).max(80),
      family: z.enum(["39", "29", "custom"]),
      line: z.enum(["19", "14", "9"]),
      blockL: z.number().min(5).max(100),
      blockH: z.number().min(5).max(100),
      blockT: z.number().min(5).max(60),
      joint: z.number().min(0).max(5),
      wallHeight: z.number().min(0.5).max(30),
      waste: z.number().min(0).max(50),
    }),
    response: z.object({ project: projectOut }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      await requireProject(ctx, user.id, args.projectId);
      const db = ctx.db<typeof schema>();
      const updated = await db
        .update(schema.projects)
        .set({
          name: args.name,
          family: args.family,
          line: args.line,
          blockL: args.blockL,
          blockH: args.blockH,
          blockT: args.blockT,
          joint: args.joint,
          wallHeight: args.wallHeight,
          waste: args.waste,
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, args.projectId))
        .returning();
      const row = updated[0];
      if (!row) throw new Error("Projeto não encontrado.");
      ctx.invalidateQueries();
      return { project: projectToOut(row) };
    },
  }),

  deleteProject: defineAction({
    description: "Exclui um projeto e todas as suas paredes e a planta importada.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const user = await requireUser(ctx, args.token);
      const project = await requireProject(ctx, user.id, args.projectId);
      const db = ctx.db<typeof schema>();
      if (project.planBlobKey) {
        await ctx.blobs.delete(project.planBlobKey).catch(() => undefined);
      }
      await db.delete(schema.walls).where(eq(schema.walls.projectId, args.projectId));
      await db
        .delete(schema.projects)
        .where(eq(schema.projects.id, args.projectId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listWalls: defineAction({
    description: "Lista as paredes de um projeto, na ordem de cadastro.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
    }),
    response: z.object({ walls: z.array(wallOut) }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      await requireProject(ctx, user.id, args.projectId);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.walls)
        .where(eq(schema.walls.projectId, args.projectId))
        .orderBy(asc(schema.walls.sortOrder), asc(schema.walls.id));
      return { walls: rows.map(wallToOut) };
    },
  }),

  addWall: defineAction({
    description:
      "Adiciona uma parede ao projeto, com comprimento, altura, encontros (L/T) nas extremidades e no meio da parede, blocos pilar colocados manualmente (inclusive no início da parede, posição 0, cada um com altura própria em metros ou em fiadas, podendo passar da altura da parede), modelo do bloco pilar (19x19, 19x29 ou 19x39) e pilares automáticos por espaçamento em metros (também com altura própria opcional, em metros ou em fiadas, podendo passar da altura da parede), divisa e vãos detalhados.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
      wall: wallInput,
    }),
    response: z.object({ wall: wallOut }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      await requireProject(ctx, user.id, args.projectId);
      assertWallRules(args.wall);
      const db = ctx.db<typeof schema>();
      const count = await db
        .select({ id: schema.walls.id })
        .from(schema.walls)
        .where(eq(schema.walls.projectId, args.projectId));
      const inserted = await db
        .insert(schema.walls)
        .values({
          projectId: args.projectId,
          name: args.wall.name,
          lengthM: args.wall.lengthM,
          heightM: args.wall.heightM,
          openingsArea: args.wall.openingsArea,
          boundary: args.wall.boundary ? 1 : 0,
          startConn: args.wall.startConn,
          endConn: args.wall.endConn,
          openingsJson: JSON.stringify(args.wall.openings),
          midConnsJson: JSON.stringify(args.wall.midConns),
          pilaresJson: JSON.stringify(args.wall.pilares),
          pilarModel: args.wall.pilarModel,
          pilarSpacingM: args.wall.pilarSpacingM,
          pilarSpacingAlturaModo: args.wall.pilarSpacingAlturaModo,
          pilarSpacingAlturaValor: args.wall.pilarSpacingAlturaValor,
          geomJson: args.wall.geom ? JSON.stringify(args.wall.geom) : null,
          sortOrder: count.length,
        })
        .returning();
      const row = inserted[0];
      if (!row) throw new Error("Não foi possível salvar a parede.");
      await db
        .update(schema.projects)
        .set({ updatedAt: new Date() })
        .where(eq(schema.projects.id, args.projectId));
      ctx.invalidateQueries();
      return { wall: wallToOut(row) };
    },
  }),

  updateWall: defineAction({
    description: "Atualiza os dados de uma parede existente do projeto.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
      wallId: z.number().int().positive(),
      wall: wallInput,
    }),
    response: z.object({ wall: wallOut }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      await requireProject(ctx, user.id, args.projectId);
      assertWallRules(args.wall);
      const db = ctx.db<typeof schema>();
      const updated = await db
        .update(schema.walls)
        .set({
          name: args.wall.name,
          lengthM: args.wall.lengthM,
          heightM: args.wall.heightM,
          openingsArea: args.wall.openingsArea,
          boundary: args.wall.boundary ? 1 : 0,
          startConn: args.wall.startConn,
          endConn: args.wall.endConn,
          openingsJson: JSON.stringify(args.wall.openings),
          midConnsJson: JSON.stringify(args.wall.midConns),
          pilaresJson: JSON.stringify(args.wall.pilares),
          pilarModel: args.wall.pilarModel,
          pilarSpacingM: args.wall.pilarSpacingM,
          pilarSpacingAlturaModo: args.wall.pilarSpacingAlturaModo,
          pilarSpacingAlturaValor: args.wall.pilarSpacingAlturaValor,
          geomJson: args.wall.geom ? JSON.stringify(args.wall.geom) : null,
        })
        .where(
          and(
            eq(schema.walls.id, args.wallId),
            eq(schema.walls.projectId, args.projectId),
          ),
        )
        .returning();
      const row = updated[0];
      if (!row) throw new Error("Parede não encontrada.");
      ctx.invalidateQueries();
      return { wall: wallToOut(row) };
    },
  }),

  deleteWall: defineAction({
    description: "Exclui uma parede do projeto.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
      wallId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const user = await requireUser(ctx, args.token);
      await requireProject(ctx, user.id, args.projectId);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.walls)
        .where(
          and(
            eq(schema.walls.id, args.wallId),
            eq(schema.walls.projectId, args.projectId),
          ),
        );
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  clearWalls: defineAction({
    description: "Remove todas as paredes de um projeto.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const user = await requireUser(ctx, args.token);
      await requireProject(ctx, user.id, args.projectId);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.walls).where(eq(schema.walls.projectId, args.projectId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  uploadPlan: defineAction({
    description:
      "Salva a planta baixa importada (imagem JPG/PNG ou PDF, em base64) no projeto, substituindo a anterior.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
      fileName: z.string().trim().min(1).max(200),
      mimeType: z.string().min(1).max(100),
      dataBase64: z.string().min(1).max(14_000_000),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const user = await requireUser(ctx, args.token);
      const project = await requireProject(ctx, user.id, args.projectId);
      const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
      if (!allowed.includes(args.mimeType)) {
        throw new Error("Formato não suportado. Envie uma imagem JPG/PNG ou um PDF.");
      }
      const db = ctx.db<typeof schema>();
      const key = `plan-${args.projectId}`;
      const bin = atob(args.dataBase64.replace(/\s/g, ""));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      if (project.planBlobKey && project.planBlobKey !== key) {
        await ctx.blobs.delete(project.planBlobKey).catch(() => undefined);
      }
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      await db
        .update(schema.projects)
        .set({
          planBlobKey: key,
          planMime: args.mimeType,
          planName: args.fileName,
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, args.projectId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getPlan: defineAction({
    description: "Retorna a URL temporária da planta importada do projeto, se houver.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
    }),
    response: z.object({
      url: z.string().nullable(),
      mime: z.string().nullable(),
      name: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const user = await requireUser(ctx, args.token);
      const project = await requireProject(ctx, user.id, args.projectId);
      if (!project.planBlobKey) return { url: null, mime: null, name: null };
      const url = await ctx.blobs.getUrl(project.planBlobKey);
      return { url, mime: project.planMime, name: project.planName };
    },
  }),

  removePlan: defineAction({
    description: "Remove a planta importada do projeto.",
    request: z.object({
      token: z.string().min(1),
      projectId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const user = await requireUser(ctx, args.token);
      const project = await requireProject(ctx, user.id, args.projectId);
      const db = ctx.db<typeof schema>();
      if (project.planBlobKey) {
        await ctx.blobs.delete(project.planBlobKey).catch(() => undefined);
      }
      await db
        .update(schema.projects)
        .set({ planBlobKey: null, planMime: null, planName: null, updatedAt: new Date() })
        .where(eq(schema.projects.id, args.projectId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
