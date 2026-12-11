import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { setFailureNoticeText } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import {
countRows,
modulateWall,
pieceLabels,
pieceSet,
pilarAlturaDesc,
pilarLabel,
projectTotals,
type BlockSpec, type PieceKind,
type WallInput
} from "./lib/modulation";
import { FirstCourseStrip, PlanFirstCourse, type GeomWall } from "./lib/drawings";
import { WallForm, type WallDraft } from "./components/WallForm";
import { Report } from "./components/Report";
import { Catalog } from "./components/Catalog";
import {
Construction3D,
type GeomRect,
type WallLayoutUpdate,
} from "./components/Construction3D";
import type { BlockLine } from "./lib/catalog";

setFailureNoticeText((_error, message) => message);

const FIELDS = actionFields<typeof Actions>();

type Project = ApiResponse<typeof api, "listProjects">["projects"][number];
type WallRow = ApiResponse<typeof api, "listWalls">["walls"][number];
type TabId = "painel" | "modulacao" | "vista3d" | "catalogo" | "relatorio";

function fmt(n: number, digits = 2): string {
  return n.toFixed(digits).replace(".", ",");
}

function specOf(p: Project): BlockSpec {
  return {
    family: p.family,
    line: p.line,
    blockL: p.blockL,
    blockH: p.blockH,
    blockT: p.blockT,
    joint: p.joint,
  };
}

function toWallInput(w: WallRow): WallInput {
  return {
    id: w.id,
    nome: w.name,
    comprimentoM: w.lengthM,
    alturaM: w.heightM,
    descontoVaosM2: w.openingsArea,
    divisa: w.boundary,
    inicioTipo: w.startConn,
    fimTipo: w.endConn,
    encontrosMeio: w.midConns.map((m) => m.posCm),
    pilares: w.pilares,
    pilarModelo: w.pilarModel,
    pilarEspacamentoM: w.pilarSpacingM,
    pilarEspacAlturaModo: w.pilarSpacingAlturaModo,
    pilarEspacAlturaValor: w.pilarSpacingAlturaValor,
    vaos: w.openings,
  };
}

function draftOf(w: WallRow): WallDraft {
  return {
    name: w.name,
    lengthM: w.lengthM,
    heightM: w.heightM,
    openingsArea: w.openingsArea,
    boundary: w.boundary,
    startConn: w.startConn,
    endConn: w.endConn,
    openings: w.openings,
    midConns: w.midConns,
    pilares: w.pilares,
    pilarModel: w.pilarModel,
    pilarSpacingM: w.pilarSpacingM,
    pilarSpacingAlturaModo: w.pilarSpacingAlturaModo,
    pilarSpacingAlturaValor: w.pilarSpacingAlturaValor,
    geom: w.geom,
  };
}

const cardCls = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const inputCls =
  "w-full rounded-lg border border-[var(--border)] bg-[#0b1626] px-3 py-2 text-[var(--text)]";
const labelCls = "mb-1 block text-xs text-[var(--dim)]";
const btnCls =
  "rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2.5 font-semibold";
const btnPrimary =
  "rounded-lg bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-60";

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

function LoginScreen({ onAuth }: { onAuth: (token: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () =>
      mode === "login"
        ? await api.login({ username: username.trim(), password })
        : await api.register({ username: username.trim(), password }),
    onSuccess: (res) => onAuth(res.token),
    onError: (e) => setError(e instanceof Error ? e.message : "Não foi possível entrar."),
  });

  function submit() {
    if (username.trim().length < 3) {
      setError("Informe um usuário com pelo menos 3 caracteres.");
      return;
    }
    if (password.length < 4) {
      setError("A senha precisa de pelo menos 4 caracteres.");
      return;
    }
    setError(null);
    mutation.mutate();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="mb-1 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--accent)] text-lg font-black text-white">
            CR
          </div>
          <div>
            <h1 className="text-lg font-extrabold leading-tight text-[var(--text)]">
              Construção Rápido
            </h1>
            <p className="text-xs text-[var(--dim)]">Modulação de bloco estrutural</p>
          </div>
        </div>
        <p className="mb-4 mt-3 text-sm text-[var(--dim)]">
          {mode === "login"
            ? "Entre com o usuário do administrador ou de um usuário cadastrado."
            : "Crie sua conta. A primeira conta do app vira a do administrador."}
        </p>
        <div className="flex flex-col gap-3">
          <div>
            <label className={labelCls} htmlFor="login-user">Usuário</label>
            {mode === "login" ? (
              <input
                id="login-user"
                className={inputCls}
                autoComplete="username"
                {...FIELDS.login.username}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            ) : (
              <input
                id="login-user"
                className={inputCls}
                autoComplete="username"
                {...FIELDS.register.username}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            )}
          </div>
          <div>
            <label className={labelCls} htmlFor="login-pass">Senha</label>
            {mode === "login" ? (
              <input
                id="login-pass"
                className={inputCls}
                type="password"
                autoComplete="current-password"
                {...FIELDS.login.password}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit();
                }}
              />
            ) : (
              <input
                id="login-pass"
                className={inputCls}
                type="password"
                autoComplete="new-password"
                {...FIELDS.register.password}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit();
                }}
              />
            )}
          </div>
          {error && (
            <p className="rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">{error}</p>
          )}
          <button
            type="button"
            className={btnPrimary}
            onClick={submit}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
          </button>
          <button
            type="button"
            className="text-sm font-semibold text-[var(--cyan)]"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError(null);
            }}
          >
            {mode === "login" ? "Ainda não tenho conta — cadastrar" : "Já tenho conta — entrar"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export function App() {
  const [token, setToken] = useState<string>(() => {
    try {
      return localStorage.getItem("cr-token") ?? "";
    } catch {
      return "";
    }
  });
  const me = useQuery({
    queryKey: ["me", token],
    queryFn: () => api.me({ token }),
    enabled: token !== "",
  });

  useEffect(() => {
    if (token && me.data && !me.data.user) {
      try {
        localStorage.removeItem("cr-token");
      } catch {
        /* ignore */
      }
      setToken("");
    }
  }, [token, me.data]);

  if (!token) {
    return (
      <LoginScreen
        onAuth={(t) => {
          try {
            localStorage.setItem("cr-token", t);
          } catch {
            /* ignore */
          }
          setToken(t);
        }}
      />
    );
  }
  if (me.isPending || !me.data?.user) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--bg)] text-[var(--dim)]">
        Carregando…
      </div>
    );
  }
  return (
    <MainApp
      token={token}
      username={me.data.user.username}
      role={me.data.user.role}
      onLogout={() => {
        void api.logout({ token }).catch(() => undefined);
        try {
          localStorage.removeItem("cr-token");
        } catch {
          /* ignore */
        }
        setToken("");
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// Casca principal
// ---------------------------------------------------------------------------

function MainApp({
  token,
  username,
  role,
  onLogout,
}: {
  token: string;
  username: string;
  role: "admin" | "user";
  onLogout: () => void;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabId>("painel");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);

  const projects = useQuery({
    queryKey: ["projects", token],
    queryFn: () => api.listProjects({ token }),
  });

  useEffect(() => {
    const list = projects.data?.projects;
    if (list && list.length > 0 && !list.some((p) => p.id === selectedId)) {
      setSelectedId(list[0]!.id);
    }
    if (list && list.length === 0) setSelectedId(null);
  }, [projects.data, selectedId]);

  const project = projects.data?.projects.find((p) => p.id === selectedId) ?? null;

  const walls = useQuery({
    queryKey: ["walls", token, project?.id],
    queryFn: () => api.listWalls({ token, projectId: project!.id }),
    enabled: project != null,
  });

  const createProject = useMutation({
    mutationFn: async () => await api.createProject({ token, name: newName.trim() }),
    onSuccess: (res) => {
      setNewName("");
      setCreateError(null);
      setSelectedId(res.project.id);
      void queryClient.invalidateQueries({ queryKey: ["projects", token] });
    },
    onError: (e) => setCreateError(e instanceof Error ? e.message : "Não foi possível criar."),
  });

  const deleteProject = useMutation({
    mutationFn: async () => await api.deleteProject({ token, projectId: project!.id }),
    onSuccess: () => {
      setConfirmDeleteProject(false);
      setSelectedId(null);
      void queryClient.invalidateQueries({ queryKey: ["projects", token] });
    },
  });

  const tabs: { id: TabId; label: string }[] = [
    { id: "painel", label: "Visão geral" },
    { id: "modulacao", label: "Modulação" },
    { id: "vista3d", label: "Construção 3D" },
    { id: "catalogo", label: "Catálogo de blocos" },
    { id: "relatorio", label: "Relatório PDF" },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="no-print sticky top-0 z-10 border-b border-[var(--border)] bg-[#0e1929] pt-safe">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-2 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label className="sr-only" htmlFor="project-select">Projeto</label>
            <select
              id="project-select"
              className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 font-semibold sm:max-w-xs"
              value={project?.id ?? ""}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              disabled={!projects.data?.projects.length}
            >
              {projects.data?.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              {!projects.data?.projects.length && <option value="">Nenhum projeto</option>}
            </select>
          </div>
          <span className="rounded-md bg-[#173a50] px-2 py-1 text-xs font-semibold text-[#8eeafa]">
            {username} · {role === "admin" ? "Administrador" : "Usuário"}
          </span>
          <button type="button" className={btnCls} onClick={onLogout}>
            Sair
          </button>
        </div>
        <nav className="mx-auto flex max-w-[1200px] flex-wrap gap-2 px-4 pb-3" aria-label="Abas">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={
                tab === t.id
                  ? "rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-white"
                  : "rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2 font-semibold"
              }
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-5 pb-safe">
        {projects.isPending && <p className="text-[var(--dim)]">Carregando projetos…</p>}
        {projects.isError && (
          <p className="rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">
            Não foi possível carregar os projetos. Tente sair e entrar de novo.
          </p>
        )}

        {projects.data && projects.data.projects.length === 0 && (
          <section className={cardCls}>
            <h2 className="mb-2 text-lg font-bold">Crie o primeiro projeto</h2>
            <p className="mb-4 text-sm text-[var(--dim)]">
              Dê um nome (ex.: Casa do sítio) e comece cadastrando as paredes
              na aba Modulação.
            </p>
            <div className="flex flex-wrap gap-2">
              <div className="min-w-[220px] flex-1">
                <label className={labelCls} htmlFor="new-project-name">Nome do projeto</label>
                <input
                  id="new-project-name"
                  className={inputCls}
                  {...FIELDS.createProject.name}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Minha construção"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={createProject.isPending}
                  onClick={() => {
                    if (!newName.trim()) {
                      setCreateError("Dê um nome ao projeto.");
                      return;
                    }
                    createProject.mutate();
                  }}
                >
                  Criar projeto
                </button>
              </div>
            </div>
            {createError && (
              <p className="mt-3 rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">
                {createError}
              </p>
            )}
          </section>
        )}

        {project && (
          <>
            {tab !== "relatorio" && (
              <div className="no-print mb-4 flex flex-wrap items-center gap-2">
                <div className="min-w-[200px] flex-1">
                  <label className={labelCls} htmlFor="new-project-name-2">Novo projeto</label>
                  <input
                    id="new-project-name-2"
                    className={inputCls}
                    {...FIELDS.createProject.name}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Nome do novo projeto"
                  />
                </div>
                <div className="flex items-end gap-2 pt-4">
                  <button
                    type="button"
                    className={btnCls}
                    disabled={createProject.isPending}
                    onClick={() => {
                      if (!newName.trim()) {
                        setCreateError("Dê um nome ao novo projeto.");
                        return;
                      }
                      setCreateError(null);
                      createProject.mutate();
                    }}
                  >
                    + Criar
                  </button>
                  {confirmDeleteProject ? (
                    <button
                      type="button"
                      className="rounded-lg bg-[var(--red)] px-4 py-2.5 font-semibold text-white"
                      onClick={() => deleteProject.mutate()}
                      disabled={deleteProject.isPending}
                    >
                      Confirmar exclusão
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2.5 font-semibold text-[var(--red)]"
                      onClick={() => setConfirmDeleteProject(true)}
                    >
                      Excluir projeto
                    </button>
                  )}
                </div>
                {createError && (
                  <p className="w-full rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">
                    {createError}
                  </p>
                )}
              </div>
            )}

            {walls.isPending && <p className="text-[var(--dim)]">Carregando paredes…</p>}
            {walls.data && tab === "painel" && (
              <Overview
                key={project.id}
                token={token}
                project={project}
                walls={walls.data.walls}
                onShow3D={() => setTab("vista3d")}
              />
            )}
            {walls.data && tab === "modulacao" && (
              <ModulationTab
                token={token}
                project={project}
                walls={walls.data.walls}
                onShow3D={() => setTab("vista3d")}
              />
            )}
            {walls.data && tab === "vista3d" && (
              <View3DLoader token={token} project={project} walls={walls.data.walls} />
            )}
            {tab === "catalogo" && <Catalog projectLine={project.line} />}
            {walls.data && tab === "relatorio" && (
              <ReportLoader token={token} project={project} walls={walls.data.walls} />
            )}
          </>
        )}
      </main>

      <footer className="no-print px-4 pb-8 text-center text-xs text-[var(--dim)]">
        Construção Rápido · Os cálculos são estimativas de modulação e dependem de
        conferência técnica e do projeto estrutural.
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Visão geral: estatísticas + parâmetros do projeto
// ---------------------------------------------------------------------------

function Overview({
  token,
  project,
  walls,
  onShow3D,
}: {
  token: string;
  project: Project;
  walls: WallRow[];
  onShow3D: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(project.name);
  const [family, setFamily] = useState<Project["family"]>(project.family);
  const [line, setLine] = useState<BlockLine>(project.line);
  const [blockL, setBlockL] = useState(String(project.blockL));
  const [blockH, setBlockH] = useState(String(project.blockH));
  const [blockT, setBlockT] = useState(String(project.blockT));
  const [joint, setJoint] = useState(String(project.joint));
  const [wallHeight, setWallHeight] = useState(String(project.wallHeight));
  const [waste, setWaste] = useState(String(project.waste));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const spec = specOf(project);
  const wallInputs = useMemo(() => walls.map(toWallInput), [walls]);
  const mods = useMemo(
    () => wallInputs.map((w) => modulateWall(w, spec, project.wallHeight)),
    [wallInputs, spec, project.wallHeight],
  );
  const totals = useMemo(
    () => projectTotals(mods, wallInputs, project.waste),
    [mods, wallInputs, project.waste],
  );

  const save = useMutation({
    mutationFn: async () =>
      await api.updateProject({
        token,
        projectId: project.id,
        name: name.trim(),
        family,
        line,
        blockL: Number(blockL) || 39,
        blockH: Number(blockH) || 19,
        blockT: Number(blockT) || 14,
        joint: Number(joint) || 0,
        wallHeight: Number(wallHeight) || 2.8,
        waste: Number(waste) || 0,
      }),
    onSuccess: () => {
      setSaved(true);
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ["projects", token] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Não foi possível salvar."),
  });

  function pickFamily(f: Project["family"]) {
    setFamily(f);
    if (f === "39") {
      setBlockL("39");
      setBlockH("19");
      setBlockT(line);
    } else if (f === "29") {
      setBlockL("29");
      setBlockH("19");
      setBlockT(line);
    }
    setSaved(false);
  }

  function pickLine(l: BlockLine) {
    setLine(l);
    // A linha do catálogo é a espessura do bloco: trocar a linha troca
    // a espessura usada na modulação, na elevação e nos materiais.
    if (family !== "custom") setBlockT(l);
    setSaved(false);
  }

  const stats: { label: string; value: string }[] = [
    { label: "Paredes cadastradas", value: String(totals.paredes) },
    { label: "Comprimento total", value: `${fmt(totals.comprimentoTotalM)} m` },
    { label: "Blocos estimados (com perda)", value: String(totals.blocosComPerda) },
    { label: "Área de paredes", value: `${fmt(totals.areaLiquidaM2)} m²` },
  ];

  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-4">
            <span className="text-sm text-[var(--dim)]">{s.label}</span>
            <b className="mt-1 block text-2xl">{s.value}</b>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={btnPrimary}
          onClick={onShow3D}
          disabled={walls.length === 0}
        >
          Ver construção em 3D
        </button>
        <span className="text-sm text-[var(--dim)]">
          {walls.length === 0
            ? "Cadastre as paredes na aba Modulação para montar a construção em 3D."
            : "Monta a construção com as paredes já moduladas — fiadas, blocos, amarrações, canaletas, portas, janelas e pilares — para girar, aproximar e ver de todos os lados."}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className={`${cardCls} lg:col-span-2`}>
          <h2 className="mb-3 text-base font-bold">Parâmetros do projeto</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="p-name">Nome do projeto</label>
              <input
                id="p-name"
                className={inputCls}
                {...FIELDS.updateProject.name}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="p-family">Tipo de bloco estrutural</label>
              <select
                id="p-family"
                className={inputCls}
                value={family}
                onChange={(e) => pickFamily(e.target.value as Project["family"])}
              >
                <option value="39">Família 39 — bloco de 39 cm (módulo 40 cm)</option>
                <option value="29">Família 29 — bloco de 29 cm (módulo 30 cm)</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="p-line">Linha do bloco (catálogo)</label>
              <select
                id="p-line"
                className={inputCls}
                {...FIELDS.updateProject.line}
                value={line}
                onChange={(e) => pickLine(e.target.value as BlockLine)}
              >
                <option value="19">Linha 19 — espessura 19 cm</option>
                <option value="14">Linha 14 — espessura 14 cm</option>
                <option value="9">Linha 9 — espessura 9 cm</option>
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="p-blockl">Comprimento do bloco (cm)</label>
              <input
                id="p-blockl"
                className={inputCls}
                type="number"
                {...FIELDS.updateProject.blockL}
                value={blockL}
                disabled={family !== "custom"}
                onChange={(e) => {
                  setBlockL(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="p-blockh">Altura do bloco (cm)</label>
              <input
                id="p-blockh"
                className={inputCls}
                type="number"
                {...FIELDS.updateProject.blockH}
                value={blockH}
                disabled={family !== "custom"}
                onChange={(e) => {
                  setBlockH(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="p-blockt">Espessura do bloco (cm)</label>
              <input
                id="p-blockt"
                className={inputCls}
                type="number"
                {...FIELDS.updateProject.blockT}
                value={blockT}
                disabled={family !== "custom"}
                onChange={(e) => {
                  setBlockT(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="p-joint">Espessura da junta (cm)</label>
              <input
                id="p-joint"
                className={inputCls}
                type="number"
                step={0.1}
                {...FIELDS.updateProject.joint}
                value={joint}
                onChange={(e) => {
                  setJoint(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="p-height">Altura da parede (m)</label>
              <input
                id="p-height"
                className={inputCls}
                type="number"
                step={0.1}
                {...FIELDS.updateProject.wallHeight}
                value={wallHeight}
                onChange={(e) => {
                  setWallHeight(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="p-waste">Perda estimada (%)</label>
              <input
                id="p-waste"
                className={inputCls}
                type="number"
                step={1}
                {...FIELDS.updateProject.waste}
                value={waste}
                onChange={(e) => {
                  setWaste(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
          </div>
          {family !== "custom" && (
            <p className="mt-2 text-sm text-[var(--dim)]">
              As dimensões seguem a família e a linha do catálogo escolhidas: a
              espessura do bloco é a da linha (19, 14 ou 9 cm). Para medidas
              diferentes, use “Personalizado”. Veja todas as peças na aba
              Catálogo de blocos.
            </p>
          )}
          {error && (
            <p className="mt-3 rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">{error}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className={btnPrimary}
              disabled={save.isPending}
              onClick={() => {
                if (!name.trim()) {
                  setError("Dê um nome ao projeto.");
                  return;
                }
                save.mutate();
              }}
            >
              {save.isPending ? "Salvando…" : "Salvar parâmetros"}
            </button>
            {saved && <span className="self-center text-sm text-[var(--green)]">Salvo ✓</span>}
          </div>
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-base font-bold">Fluxo de trabalho</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--dim)]">
            <li>Cadastre as paredes à mão na aba Modulação.</li>
            <li>Confira a primeira fiada: cantos em L e encontros em T primeiro.</li>
            <li>Veja as quantidades por parede e o total de materiais.</li>
            <li>Imprima o relatório ou salve em PDF, uma folha por parede.</li>
          </ol>
          <div className="mt-4 rounded-lg border-l-4 border-[var(--amber)] bg-[#2b261a] px-3 py-2 text-sm text-[#f4dfb4]">
            Regra de ouro da modulação: parede se ajusta ao módulo do bloco — nunca
            se corta o bloco para fechar a parede.
          </div>
        </section>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modulação: cadastro de paredes, quantidades e primeira fiada
// ---------------------------------------------------------------------------

const LEGEND: { kind: PieceKind; color: string }[] = [
  { kind: "inteiro", color: "#bfe6f5" },
  { kind: "meio", color: "#c9ecd4" },
  { kind: "amarrL", color: "#f6c1c1" },
  { kind: "amarrT", color: "#f2a3a3" },
  { kind: "amarrEnd", color: "#f6c1c1" },
  { kind: "canaleta", color: "#f7df9e" },
  { kind: "compensador", color: "#ffd9b0" },
];

function ModulationTab({
  token,
  project,
  walls,
  onShow3D,
}: {
  token: string;
  project: Project;
  walls: WallRow[];
  onShow3D: () => void;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<WallRow | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [selectedWallId, setSelectedWallId] = useState<number | null>(null);

  const spec = useMemo(() => specOf(project), [project]);
  const labels = useMemo(() => pieceLabels(spec), [spec]);
  const tieSet = useMemo(() => pieceSet(spec), [spec]);
  const wallInputs = useMemo(() => walls.map(toWallInput), [walls]);
  const mods = useMemo(
    () => wallInputs.map((w) => modulateWall(w, spec, project.wallHeight)),
    [wallInputs, spec, project.wallHeight],
  );

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["walls", token, project.id] });

  const addMut = useMutation({
    mutationFn: async (draft: WallDraft) =>
      await api.addWall({ token, projectId: project.id, wall: draft }),
    onSuccess: () => {
      setFormError(null);
      void invalidate();
    },
    onError: (e) => setFormError(e instanceof Error ? e.message : "Não foi possível salvar a parede."),
  });

  const updateMut = useMutation({
    mutationFn: async (args: { id: number; draft: WallDraft }) =>
      await api.updateWall({ token, projectId: project.id, wallId: args.id, wall: args.draft }),
    onSuccess: () => {
      setEditing(null);
      setFormError(null);
      void invalidate();
    },
    onError: (e) => setFormError(e instanceof Error ? e.message : "Não foi possível salvar a parede."),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) =>
      await api.deleteWall({ token, projectId: project.id, wallId: id }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      void invalidate();
    },
  });

  const clearMut = useMutation({
    mutationFn: async () => await api.clearWalls({ token, projectId: project.id }),
    onSuccess: () => {
      setConfirmClear(false);
      void invalidate();
    },
  });

  const geomItems: GeomWall[] = walls
    .map((w, i) => (w.geom ? { wall: wallInputs[i]!, mod: mods[i]!, geom: w.geom } : null))
    .filter((x): x is GeomWall => x != null);

  const selectedIndex = Math.max(
    0,
    walls.findIndex((w) => w.id === selectedWallId),
  );
  const selectedWall = walls[selectedIndex];
  const selectedInput = wallInputs[selectedIndex];
  const selectedMod = mods[selectedIndex];

  return (
    <div className="flex flex-col gap-4">
      {walls.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={btnPrimary} onClick={onShow3D}>
            Ver construção em 3D
          </button>
          <span className="text-sm text-[var(--dim)]">
            Gera a construção em 3D com estas paredes já moduladas, para
            girar, aproximar e ver de todos os lados.
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={cardCls}>
          <h2 className="mb-3 text-base font-bold">
            {editing ? `Editar parede — ${editing.name}` : "Nova parede"}
          </h2>
          {editing ? (
            <WallForm
              key={editing.id}
              initial={draftOf(editing)}
              saving={updateMut.isPending}
              error={formError}
              coursePitchCm={spec.blockH + spec.joint}
              onSubmit={(draft) => updateMut.mutate({ id: editing.id, draft })}
              onCancel={() => {
                setEditing(null);
                setFormError(null);
              }}
            />
          ) : (
            <WallForm
              key={`new-${walls.length}`}
              initial={null}
              saving={addMut.isPending}
              error={formError}
              coursePitchCm={spec.blockH + spec.joint}
              onSubmit={(draft) => addMut.mutate(draft)}
            />
          )}
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-base font-bold">Como a modulação funciona</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--dim)]">
            <li>
              Família {spec.family === "custom" ? "personalizada" : spec.family}, linha{" "}
              {spec.line} do catálogo: bloco {spec.blockT} × {spec.blockH} × {spec.blockL}{" "}
              cm, módulo de {spec.blockL + spec.joint} cm e fiada de{" "}
              {spec.blockH + spec.joint} cm. Classes A e B: fbk de 4,0 a 18 MPa;
              classe C: fbk ≥ 3,0 MPa.
            </li>
            <li>
              O {tieSet.amarrEndLabel} é sempre o início e o fim de cada
              parede: nas extremidades livres (sem encontro), ele abre e
              fecha todas as fiadas. A paginação começa pelos cantos e
              encontros: no L, o especial{" "}
              {labels.amarrL.split(" (")[0]} entra em todas as fiadas do
              canto, alternando a orientação a cada fiada — nas ímpares ao
              longo desta parede (horizontal) e nas pares ao longo da
              parede perpendicular (vertical, aparecendo nesta parede só
              pela testa); no T, a
              1ª fiada (e as ímpares) usa{" "}
              {spec.family === "29"
                ? "o bloco de 29 cm"
                : spec.family === "39"
                  ? "o especial de 34 cm (14 × 34)"
                  : "a peça curta de amarração"}{" "}
              e a 2ª fiada (e as pares) usa{" "}
              {spec.family === "29"
                ? "o bloco de 44 cm"
                : spec.family === "39"
                  ? "o especial de 54 cm (14 × 54)"
                  : "a peça longa de amarração"}
              , sempre com graute no encontro. Cantos e encontros não ganham
              bloco pilar automático.
            </li>
            <li>
              Encontro no meio da parede: se outra parede chega em T no meio
              desta, lance o encontro no formulário com a posição em cm — vale a
              mesma amarração em T, com graute no ponto. Na 1ª
              fiada (e nas ímpares) o bloco curto fecha no ponto do encontro,
              no seu tamanho real (34 cm na família 39), sem esticar; na 2ª
              fiada (e nas pares) um bloco longo único (o de 54 cm na
              família 39) atravessa o encontro, cruzando o ponto da emenda,
              sempre centralizado sobre o bloco curto da fiada ímpar, com o
              mesmo ponto central — nunca dois blocos se encontrando no
              ponto, e sem meio bloco ao lado da amarração.
            </li>
            <li>
              Bloco pilar com modelo escolhido: no formulário da parede
              você escolhe o modelo do bloco pilar (19 × 19 × 19,
              19 × 19 × 29 ou 19 × 19 × 39 cm) e onde ele entra — nos
              pontos manuais (“+ Adicionar pilar”, posição em cm) e/ou
              pelo espaçamento (um pilar a cada X m ao longo da parede,
              para muros). Os pontos do espaçamento entram na lista de
              pontos manuais, cada um com posição e altura próprias,
              para ajustar um por um ou remover. Dá para começar o
              muro com um pilar: marque
              “Pilar no início da parede (posição 0)” ou lance um ponto
              manual na posição 0. E dá para terminar o muro com um
              pilar: marque “Pilar no fim da parede” ou lance um ponto
              manual na posição do comprimento da parede — a altura
              dele é a do ponto manual do fim. Cada pilar manual tem altura
              própria: a altura da parede ou uma altura informada em
              metros ou em fiadas, podendo passar da altura da parede —
              por exemplo, um mini muro de 1 m com 4 pilares mais altos
              numa varanda; se a coluna ficar mais baixa que a parede,
              a parede continua por cima dela. Um bloco pilar por fiada
              da coluna em cada ponto, com graute, marcado em violeta
              com “P” na primeira fiada, na elevação
              e na planta, e contado no resumo e no relatório. No local
              do pilar fica só a coluna do pilar, separada da parede,
              na largura do modelo escolhido: os blocos da parede
              param antes dele e a parede continua depois, sem nenhum
              bloco da parede no trecho do pilar. Cantos e
              encontros não ganham bloco pilar automaticamente.
            </li>
            <li>Canaleta em verga, contraverga, em toda a parede na 5ª fiada e na 11ª fiada, e na cinta do topo; graute nos cantos, encontros, sempre nas duas extremidades de cada porta e janela e a cada 1,20 m ao longo da parede.</li>
            <li>Bloco não se corta: sobra fora do módulo aparece como compensador sinalizado.</li>
            <li>Parede de divisa não aceita porta nem janela.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {LEGEND.map((l) => (
              <span
                key={l.kind}
                className="flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-1 text-xs"
              >
                <span
                  className="inline-block h-3 w-5 rounded-sm border border-black/30"
                  style={{ background: l.color }}
                />
                {labels[l.kind]}
              </span>
            ))}
          </div>
        </section>
      </div>

      <section className={cardCls}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Paredes cadastradas</h2>
          {walls.length > 0 &&
            (confirmClear ? (
              <button
                type="button"
                className="rounded-lg bg-[var(--red)] px-4 py-2 font-semibold text-white"
                onClick={() => clearMut.mutate()}
                disabled={clearMut.isPending}
              >
                Confirmar: remover todas
              </button>
            ) : (
              <button type="button" className={btnCls} onClick={() => setConfirmClear(true)}>
                Limpar paredes
              </button>
            ))}
        </div>
        {walls.length === 0 && (
          <p className="text-sm text-[var(--dim)]">
            Nenhuma parede cadastrada. Adicione a primeira no formulário acima.
          </p>
        )}
        <div className="flex flex-col gap-2">
          {walls.map((w, i) => {
            const mod = mods[i]!;
            const espacAltura = pilarAlturaDesc(
              {
                alturaModo: w.pilarSpacingAlturaModo,
                alturaValor: w.pilarSpacingAlturaValor,
              },
              spec,
              mod.fiadas,
            );
            return (
              <article
                key={w.id}
                className={`rounded-xl border p-3 ${
                  selectedWall?.id === w.id
                    ? "border-[var(--cyan)] bg-[var(--surface-alt)]"
                    : "border-[var(--border)] bg-[var(--surface-alt)]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <button
                    type="button"
                    className="text-left"
                    onClick={() => setSelectedWallId(w.id)}
                    aria-label={`Ver primeira fiada de ${w.name}`}
                  >
                    <b>{w.name}</b>
                    {w.boundary && (
                      <span className="ml-2 rounded bg-[#3a2c12] px-1.5 py-0.5 text-xs font-semibold text-[var(--amber)]">
                        divisa
                      </span>
                    )}
                    <span className="block text-sm text-[var(--dim)]">
                      {fmt(w.lengthM)} m × {fmt(mod.alturaRealM)} m · {mod.fiadas} fiadas ·
                      área líq. {fmt(mod.areaLiquidaM2)} m²
                    </span>
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={btnCls}
                      onClick={() => {
                        setEditing(w);
                        setFormError(null);
                      }}
                    >
                      Editar
                    </button>
                    {confirmDeleteId === w.id ? (
                      <button
                        type="button"
                        className="rounded-lg bg-[var(--red)] px-4 py-2.5 font-semibold text-white"
                        onClick={() => deleteMut.mutate(w.id)}
                        disabled={deleteMut.isPending}
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2.5 font-semibold text-[var(--red)]"
                        onClick={() => setConfirmDeleteId(w.id)}
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--dim)]">
                  {countRows(mod, spec)
                    .filter((r) => r.count > 0)
                    .map((r) => (
                      <span key={r.label}>
                        {r.label}: <b className="text-[var(--text)]">{r.count}</b>
                      </span>
                    ))}
                  {mod.blocosPilarManuais > 0 && (
                    <span>
                      {pilarLabel(mod.pilarModelo)} (manuais, aos{" "}
                      {mod.pilarManualXs.map((p) => `${p} cm`).join(", ")}):{" "}
                      <b className="text-[var(--text)]">{mod.blocosPilarManuais}</b>
                    </span>
                  )}
                  {mod.blocosPilarEspac > 0 && (
                    <span>
                      {pilarLabel(mod.pilarModelo)} (a cada{" "}
                      {w.pilarSpacingM != null
                        ? `${fmt(w.pilarSpacingM)} m`
                        : "—"}
                      , aos {mod.pilarEspacXs.map((p) => `${p} cm`).join(", ")}
                      {espacAltura ? `, ${espacAltura}` : ""}):{" "}
                      <b className="text-[var(--text)]">{mod.blocosPilarEspac}</b>
                    </span>
                  )}
                  <span>
                    Graute: <b className="text-[var(--text)]">{mod.grautePontos} pontos</b>
                  </span>
                  <span>
                    Total: <b className="text-[var(--text)]">{mod.totalPecas} peças</b>
                  </span>
                </div>
                {mod.avisos.map((a, j) => (
                  <p
                    key={j}
                    className="mt-2 rounded-lg border-l-4 border-[var(--amber)] bg-[#2b261a] px-3 py-2 text-sm text-[#f4dfb4]"
                  >
                    {a}
                  </p>
                ))}
              </article>
            );
          })}
        </div>
      </section>

      {geomItems.length > 0 && (
        <section className={cardCls}>
          <h2 className="mb-3 text-base font-bold">Planta — primeira fiada modulada</h2>
          <PlanFirstCourse items={geomItems} spec={spec} aspect={0.75} />
          <p className="mt-2 text-sm text-[var(--dim)]">
            Desenho sobre a geometria da planta: blocos um por um, cantos
            em vermelho, arcos das portas em azul, cotas gerais em vermelho e pontos
            de graute marcados em vermelho sobre a parede — sempre nas extremidades
            de portas e janelas.
          </p>
        </section>
      )}

      <section className={cardCls}>
        <h2 className="mb-3 text-base font-bold">Primeira fiada — paginação bloco a bloco</h2>
        {selectedWall && selectedInput && selectedMod ? (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              {walls.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={
                    selectedWall.id === w.id
                      ? "rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white"
                      : "rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold"
                  }
                  onClick={() => setSelectedWallId(w.id)}
                >
                  {w.name}
                </button>
              ))}
            </div>
            <div className="overflow-x-auto rounded-xl bg-[#0a1524] p-3">
              <div className="min-w-[520px]">
                <FirstCourseStrip wall={selectedInput} mod={selectedMod} spec={spec} />
              </div>
            </div>
            <p className="mt-2 text-sm text-[var(--dim)]">
              Cantos, encontros e extremidades em vermelho abrem e fecham a
              fiada: o {tieSet.amarrEndLabel} é sempre a primeira e a última
              peça da parede. O meio bloco (verde)
              fecha o módulo; compensador tracejado em laranja indica comprimento
              fora do módulo. Nos cantos em L, o {tieSet.amarrLLabel} (
              {tieSet.amarrLLen} cm) entra em todas as fiadas, alternando a
              orientação (horizontal numa fiada, vertical na seguinte); nos encontros
              em T, o {tieSet.amarrLabel} ({tieSet.amarrLen} cm) fica sempre na
              vertical — nesta parede aparece só a testa dele ({spec.blockT} cm),
              marcada com um “X”, como nesta 1ª fiada — e a 2ª fiada usa o{" "}
              {tieSet.amarrTLabel} ({tieSet.amarrTLen} cm) na horizontal,
              centralizado sobre o {tieSet.amarrLabel}, como no catálogo.
              Linhas tracejadas vermelhas com “G” são os pontos de
              graute — sempre nas extremidades de portas e janelas.
            </p>
          </>
        ) : (
          <p className="text-sm text-[var(--dim)]">
            Adicione uma parede para gerar a prévia da primeira fiada.
          </p>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Relatório: busca a planta para recuperar a proporção da imagem
// ---------------------------------------------------------------------------

function ReportLoader({
  token,
  project,
  walls,
}: {
  token: string;
  project: Project;
  walls: WallRow[];
}) {
  const [aspect, setAspect] = useState(0.75);
  const plan = useQuery({
    queryKey: ["plan", token, project.id],
    queryFn: () => api.getPlan({ token, projectId: project.id }),
  });

  useEffect(() => {
    if (plan.data?.url && plan.data.mime !== "application/pdf") {
      const img = new Image();
      img.onload = () => setAspect(img.naturalHeight / Math.max(1, img.naturalWidth));
      img.src = plan.data.url;
    }
  }, [plan.data]);

  const geoms = useMemo(() => {
    const map = new Map<number, { x1: number; y1: number; x2: number; y2: number }>();
    for (const w of walls) if (w.geom) map.set(w.id, w.geom);
    return map;
  }, [walls]);

  if (walls.length === 0) {
    return (
      <section className={cardCls}>
        <h2 className="mb-2 text-base font-bold">Relatório do projeto</h2>
        <p className="text-sm text-[var(--dim)]">
          Cadastre as paredes na aba Modulação para gerar o relatório com uma
          folha por parede e o resumo de materiais.
        </p>
      </section>
    );
  }

  return (
    <Report
      project={project}
      spec={specOf(project)}
      walls={walls.map(toWallInput)}
      geoms={geoms}
      aspect={aspect}
    />
  );
}

// ---------------------------------------------------------------------------
// Construção 3D: busca a planta para recuperar a proporção da imagem
// (usada para posicionar as paredes que têm geometria da planta)
// ---------------------------------------------------------------------------

function View3DLoader({
  token,
  project,
  walls,
}: {
  token: string;
  project: Project;
  walls: WallRow[];
}) {
  const queryClient = useQueryClient();
  const [aspect, setAspect] = useState(0.75);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const plan = useQuery({
    queryKey: ["plan", token, project.id],
    queryFn: () => api.getPlan({ token, projectId: project.id }),
  });

  useEffect(() => {
    if (plan.data?.url && plan.data.mime !== "application/pdf") {
      const img = new Image();
      img.onload = () => setAspect(img.naturalHeight / Math.max(1, img.naturalWidth));
      img.src = plan.data.url;
    }
  }, [plan.data]);

  const geoms = useMemo(() => {
    const map = new Map<number, GeomRect>();
    for (const w of walls) if (w.geom) map.set(w.id, w.geom);
    return map;
  }, [walls]);

  // Salva a posição/ângulo arrastados na vista 3D e as uniões (L/T)
  // formadas ou desfeitas, parede por parede, no cadastro da parede.
  async function saveLayout(updates: WallLayoutUpdate[]): Promise<boolean> {
    try {
      for (const u of updates) {
        const row = walls.find((w) => w.id === u.wallId);
        if (!row) continue;
        const draft = draftOf(row);
        draft.geom = u.geom;
        draft.startConn = u.startConn;
        draft.endConn = u.endConn;
        draft.midConns = u.midConns.map((posCm) => ({ posCm }));
        await api.updateWall({
          token,
          projectId: project.id,
          wallId: row.id,
          wall: draft,
        });
      }
      setLayoutError(null);
      await queryClient.invalidateQueries({
        queryKey: ["walls", token, project.id],
      });
      return true;
    } catch (e) {
      setLayoutError(
        e instanceof Error
          ? e.message
          : "Não foi possível salvar a posição das paredes.",
      );
      return false;
    }
  }

  if (walls.length === 0) {
    return (
      <section className={cardCls}>
        <h2 className="mb-2 text-base font-bold">Construção em 3D</h2>
        <p className="text-sm text-[var(--dim)]">
          Cadastre as paredes na aba Modulação para gerar a construção em 3D
          com as paredes já moduladas — fiadas, blocos, amarrações,
          canaletas, portas, janelas e pilares.
        </p>
      </section>
    );
  }

  return (
    <section className={cardCls}>
      <h2 className="mb-3 text-base font-bold">
        Construção em 3D — {project.name}
      </h2>
      {layoutError && (
        <p className="mb-3 rounded-lg bg-[#3a1d22] px-3 py-2 text-sm text-[#ffb4b8]">
          {layoutError}
        </p>
      )}
      <Construction3D
        spec={specOf(project)}
        wallHeight={project.wallHeight}
        walls={walls.map(toWallInput)}
        geoms={geoms}
        aspect={aspect}
        onSaveLayout={saveLayout}
      />
    </section>
  );
}
