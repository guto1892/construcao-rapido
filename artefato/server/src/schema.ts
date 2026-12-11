// Drizzle schema for Construção Rápido.
//
// users: contas de acesso (o primeiro cadastro vira administrador).
// sessions: tokens de login ativos.
// projects: projetos de modulação salvos por usuário, com os parâmetros
//   do bloco e a referência (blob key) da planta importada.
// walls: paredes cadastradas (manualmente ou aceitas do scanner), com
//   vãos em JSON e geometria opcional vinda da detecção na planta.

import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passHash: text("pass_hash").notNull(),
  salt: text("salt").notNull(),
  role: text("role", { enum: ["admin", "user"] })
    .notNull()
    .default("user"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sessions = sqliteTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  // Família do bloco estrutural: "39" (14x19x39, módulo 40 cm),
  // "29" (14x19x29, módulo 30 cm) ou "custom" (personalizado).
  family: text("family", { enum: ["39", "29", "custom"] })
    .notNull()
    .default("39"),
  // Linha do catálogo escolhida por projeto: a espessura do bloco
  // (19, 14 ou 9 cm). Define as peças do catálogo usadas na modulação.
  line: text("line", { enum: ["19", "14", "9"] })
    .notNull()
    .default("14"),
  blockL: real("block_l").notNull().default(39), // comprimento do bloco (cm)
  blockH: real("block_h").notNull().default(19), // altura do bloco (cm)
  blockT: real("block_t").notNull().default(14), // espessura do bloco (cm)
  joint: real("joint").notNull().default(1), // junta (cm)
  wallHeight: real("wall_height").notNull().default(2.8), // altura geral (m)
  waste: real("waste").notNull().default(5), // perda estimada (%)
  planBlobKey: text("plan_blob_key"),
  planMime: text("plan_mime"),
  planName: text("plan_name"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const walls = sqliteTable("walls", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id")
    .notNull()
    .references(() => projects.id),
  name: text("name").notNull(),
  lengthM: real("length_m").notNull(),
  heightM: real("height_m"), // null = usa a altura geral do projeto
  openingsArea: real("openings_area").notNull().default(0), // desconto simples (m²)
  boundary: integer("boundary").notNull().default(0), // 1 = parede de divisa (sem vãos)
  startConn: text("start_conn", { enum: ["livre", "L", "T"] })
    .notNull()
    .default("livre"),
  endConn: text("end_conn", { enum: ["livre", "L", "T"] })
    .notNull()
    .default("livre"),
  // Vãos detalhados: [{tipo,larguraCm,alturaCm,peitorilCm,posCm}]
  openingsJson: text("openings_json").notNull().default("[]"),
  // Encontros em T no meio da parede: [{posCm}] — posição a partir do início.
  midConnsJson: text("mid_conns_json").notNull().default("[]"),
  // Blocos pilar colocados manualmente: [{posCm}] — posição a partir do início.
  pilaresJson: text("pilares_json").notNull().default("[]"),
  // Modelo do bloco pilar da parede: 19 × 19 × 19, 19 × 19 × 29 ou
  // 19 × 19 × 39 cm (espessura × altura × comprimento).
  pilarModel: text("pilar_model", { enum: ["19x19", "19x29", "19x39"] })
    .notNull()
    .default("19x39"),
  // Pilares automáticos pelo espaçamento (m): um pilar a cada X m ao
  // longo da parede (muros). null = sem pilares por espaçamento.
  pilarSpacingM: real("pilar_spacing_m"),
  // Altura dos pilares do espaçamento: a da parede ("parede") ou uma
  // altura própria para todos eles, em metros ("metros") ou em
  // número de fiadas ("fiadas") — igual à dos pilares manuais,
  // podendo passar da altura da parede.
  pilarSpacingAlturaModo: text("pilar_spacing_altura_modo", {
    enum: ["parede", "metros", "fiadas"],
  })
    .notNull()
    .default("parede"),
  // Metros (modo "metros") ou nº de fiadas (modo "fiadas");
  // null no modo "parede".
  pilarSpacingAlturaValor: real("pilar_spacing_altura_valor"),
  // Geometria na planta (coordenadas normalizadas 0..1), quando veio do scanner.
  geomJson: text("geom_json"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
