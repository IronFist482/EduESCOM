import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Menu, X, LogOut, Eye, EyeOff, ArrowLeft, Layers, GitBranch, BarChart3,
  Zap, Search, Network, Code2, ChevronRight, BookOpen, Video, Copy, Check,
  ShieldCheck, Users, Plus, Trash2, KeyRound, Link2, Upload, Mail, RefreshCw, Activity, ChevronDown, Pencil, X as XIcon,
} from "lucide-react";
import { api, getToken, setToken, type ApiUser, type ApiProblem } from "./api";
import { getSimulator } from "./simulations";

// ─── Marca ──────────────────────────────────────────────────────────────────────

function Brand({ light = false, size = "md" }: { light?: boolean; size?: "sm" | "md" | "lg" }) {
  const dim = size === "lg" ? 38 : size === "sm" ? 24 : 30;
  const txt = size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-xl";
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ width: dim, height: dim, background: light ? "rgba(255,255,255,0.12)" : "#025373" }}
      >
        <Code2 size={dim * 0.58} className={light ? "text-[#D0E5F2]" : "text-white"} />
      </div>
      <div className="leading-none">
        <div style={{ fontFamily: "'Fraunces', serif" }}
          className={`${txt} font-semibold tracking-tight ${light ? "text-white" : "text-[#025373]"}`}>
          EduESCOM
        </div>
        <div className={`text-[10px] tracking-wide ${light ? "text-[#69A7BF]" : "text-[#4E84A6]"}`}>
          Simulación de Códigos
        </div>
      </div>
    </div>
  );
}

// ─── Estilo por tipo de algoritmo ─────────────────────────────────────────────────

const TIPO_STYLE: Record<string, { color: string; icon: React.ReactNode }> = {
  "Programación Dinámica": { color: "#4E84A6", icon: <Layers size={20} /> },
  "Divide y Vencerás": { color: "#735E51", icon: <GitBranch size={20} /> },
  "Ordenamiento": { color: "#69A7BF", icon: <BarChart3 size={20} /> },
  "Algoritmos Voraces": { color: "#025373", icon: <Zap size={20} /> },
  "Búsqueda": { color: "#4E84A6", icon: <Search size={20} /> },
  "Grafos": { color: "#735E51", icon: <Network size={20} /> },
};
const PALETTE = ["#4E84A6", "#69A7BF", "#735E51", "#025373", "#5b8fa8"];
function tipoStyle(tipo: string) {
  if (TIPO_STYLE[tipo]) return TIPO_STYLE[tipo];
  let h = 0;
  for (let i = 0; i < tipo.length; i++) h = (h * 31 + tipo.charCodeAt(i)) % PALETTE.length;
  return { color: PALETTE[h], icon: <Code2 size={20} /> };
}

// ─── Toasts ───────────────────────────────────────────────────────────────────────

type Toast = { id: number; msg: string; kind: "ok" | "err" };
let toastSeq = 0;
function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = ++toastSeq;
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  const node = (
    <div className="fixed bottom-5 right-5 z-[100] space-y-2 max-w-sm">
      {toasts.map((t) => (
        <motion.div key={t.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
          className={`px-4 py-3 rounded-xl shadow-lg text-sm text-white ${t.kind === "ok" ? "bg-[#025373]" : "bg-[#c0392b]"}`}>
          {t.msg}
        </motion.div>
      ))}
    </div>
  );
  return { push, node };
}

// ─── Inputs reutilizables ───────────────────────────────────────────────────────

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1">{label}</label>
      <input {...props}
        className="w-full px-3 py-2.5 rounded-lg border border-border bg-input-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
    </div>
  );
}

// ─── Página de autenticación ──────────────────────────────────────────────────────

type AuthMode = "login" | "register" | "forgot";

function AuthPage({ onLogin, push }: { onLogin: (u: ApiUser, token: string) => void; push: (m: string, k?: "ok" | "err") => void }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setInfo("");
    try {
      setLoading(true);
      if (mode === "login") {
        const r = await api.login(email, pass);
        setToken(r.token);
        onLogin(r.user, r.token);
      } else if (mode === "register") {
        if (!nombre) { setError("Ingresa tu nombre."); return; }
        if (pass !== confirm) { setError("Las contraseñas no coinciden."); return; }
        if (pass.length < 8) { setError("La contraseña debe tener al menos 8 caracteres."); return; }
        const r = await api.register(nombre, email, pass);
        setInfo(r.devVerifyLink
          ? `Cuenta creada. (Modo prueba) Verifica aquí: ${r.devVerifyLink}`
          : "Cuenta creada. Revisa tu correo para verificarla antes de iniciar sesión.");
        setMode("login");
      } else {
        const r = await api.forgot(email);
        setInfo(r.devResetLink
          ? `(Modo prueba) Restablece aquí: ${r.devResetLink}`
          : "Si el correo existe, recibirás instrucciones para recuperar tu cuenta.");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div className="hidden lg:flex flex-col justify-between w-2/5 bg-[#025373] p-10 text-[#D0E5F2]">
        <Brand light size="lg" />
        <div className="space-y-6">
          <h1 style={{ fontFamily: "'Fraunces', serif" }} className="text-4xl font-light leading-tight text-white">
            Resuelve problemas<br />clasificados por<br />tipo de algoritmo.
          </h1>
          <p className="text-[#69A7BF] text-base leading-relaxed max-w-xs">
            Cada algoritmo reúne una tira de problemas con su código en C++, teoría y video explicativo.
          </p>
          <div className="flex flex-wrap gap-2">
            {["Programación Dinámica", "Divide y Vencerás", "Voraces", "Ordenamiento"].map((t) => (
              <span key={t} className="px-3 py-1 rounded-full border border-[#4E84A6]/50 text-[#69A7BF] text-sm">{t}</span>
            ))}
          </div>
        </div>
        <p className="text-[#4E84A6] text-sm">© {new Date().getFullYear()} EduESCOM · IPN ESCOM</p>
      </div>

      <div className="flex-1 flex items-center justify-center bg-[#e8f4fb] px-6 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8"><Brand /></div>
          <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
            <h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-2xl font-semibold text-foreground mb-1">
              {mode === "login" ? "Iniciar sesión" : mode === "register" ? "Crear cuenta" : "Recuperar cuenta"}
            </h2>
            <p className="text-muted-foreground text-sm mb-6">
              {mode === "login" ? "Bienvenido de vuelta" : mode === "register" ? "Empieza a practicar hoy" : "Te enviaremos un enlace a tu correo"}
            </p>

            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && (
                <Field label="Nombre completo" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ana García" />
              )}
              <Field label="Correo electrónico" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ana@correo.com" />
              {mode !== "forgot" && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Contraseña</label>
                  <div className="relative">
                    <input type={showPass ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2.5 pr-10 rounded-lg border border-border bg-input-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                    <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}
              {mode === "register" && (
                <Field label="Confirmar contraseña" type={showPass ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" />
              )}
              {error && <p className="text-destructive text-sm break-words">{error}</p>}
              {info && <p className="text-[#025373] text-sm break-words bg-[#D0E5F2]/50 rounded-lg p-2.5">{info}</p>}
              <button type="submit" disabled={loading}
                className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity mt-2 disabled:opacity-50">
                {loading ? "Procesando…" : mode === "login" ? "Iniciar sesión" : mode === "register" ? "Crear cuenta" : "Enviar enlace"}
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-border text-center text-sm text-muted-foreground space-y-1.5">
              {mode === "login" && (
                <>
                  <p>¿No tienes cuenta? <button onClick={() => { setMode("register"); setError(""); setInfo(""); }} className="text-secondary font-medium hover:underline">Regístrate</button></p>
                  <p><button onClick={() => { setMode("forgot"); setError(""); setInfo(""); }} className="text-secondary font-medium hover:underline">¿Olvidaste tu contraseña?</button></p>
                </>
              )}
              {mode !== "login" && (
                <p>¿Ya tienes cuenta? <button onClick={() => { setMode("login"); setError(""); setInfo(""); }} className="text-secondary font-medium hover:underline">Inicia sesión</button></p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Páginas de enlace (verificar / restablecer) ──────────────────────────────────

function CenteredCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#e8f4fb] px-6" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-border p-8">
        <div className="mb-6"><Brand /></div>
        {children}
      </div>
    </div>
  );
}

function VerifyPage({ token, onDone }: { token: string; onDone: () => void }) {
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [msg, setMsg] = useState("Verificando tu correo…");
  useEffect(() => {
    api.verify(token).then((r) => { setState("ok"); setMsg(r.message); })
      .catch((e) => { setState("err"); setMsg(e.message); });
  }, [token]);
  return (
    <CenteredCard>
      <div className="flex items-center gap-2 mb-3">
        {state === "ok" ? <Check className="text-green-600" /> : state === "err" ? <X className="text-destructive" /> : <RefreshCw className="animate-spin text-secondary" />}
        <h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-xl font-semibold text-foreground">Verificación de correo</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-6">{msg}</p>
      <button onClick={onDone} className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm">Ir a iniciar sesión</button>
    </CenteredCard>
  );
}

function ResetPage({ token, onDone, push }: { token: string; onDone: () => void; push: (m: string, k?: "ok" | "err") => void }) {
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (pass.length < 8) { setError("La contraseña debe tener al menos 8 caracteres."); return; }
    if (pass !== confirm) { setError("Las contraseñas no coinciden."); return; }
    try {
      setLoading(true);
      const r = await api.reset(token, pass);
      push(r.message, "ok");
      onDone();
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };
  return (
    <CenteredCard>
      <h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-xl font-semibold text-foreground mb-1">Nueva contraseña</h2>
      <p className="text-sm text-muted-foreground mb-5">Define una nueva contraseña para tu cuenta.</p>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nueva contraseña" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" />
        <Field label="Confirmar contraseña" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" />
        {error && <p className="text-destructive text-sm">{error}</p>}
        <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm disabled:opacity-50">
          {loading ? "Guardando…" : "Restablecer contraseña"}
        </button>
      </form>
    </CenteredCard>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────────

type Page = "catalog" | "problem" | "admin";

function Navbar({ page, setPage, user, onLogout }: {
  page: Page; setPage: (p: Page) => void; user: ApiUser; onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const links: { label: string; id: Page }[] = [
    { label: "Catálogo", id: "catalog" },
    ...(user.role === "admin" ? [{ label: "Administración", id: "admin" as Page }] : []),
  ];
  const RoleBadge = (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${user.role === "admin" ? "bg-[#735E51] text-white" : "bg-[#4E84A6] text-white"}`}>
      {user.role === "admin" ? "Admin" : "Usuario"}
    </span>
  );
  return (
    <header className="sticky top-0 z-50 bg-[#025373] shadow-lg" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          <button onClick={() => setPage("catalog")}><Brand light /></button>

          <nav className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <button key={l.id} onClick={() => setPage(l.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${page === l.id ? "bg-[#4E84A6]/30 text-white" : "text-[#D0E5F2]/80 hover:text-white hover:bg-white/10"}`}>
                {l.label}
              </button>
            ))}
          </nav>

          {/* Usuario + rol (arriba a la derecha) */}
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-2 text-right">
              <div className="leading-tight">
                <div className="text-white text-sm font-medium">{user.nombre}</div>
                <div className="flex items-center gap-1.5 justify-end">{RoleBadge}</div>
              </div>
              <div className="w-9 h-9 rounded-full bg-[#4E84A6] flex items-center justify-center text-white text-sm font-semibold">
                {user.nombre.charAt(0).toUpperCase()}
              </div>
            </div>
            <button onClick={onLogout} title="Salir" className="text-[#D0E5F2]/70 hover:text-white transition-colors"><LogOut size={18} /></button>
          </div>

          <button onClick={() => setOpen((v) => !v)} className="md:hidden text-[#D0E5F2]">{open ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-white/10 bg-[#025373] px-4 py-3 space-y-1">
          <div className="flex items-center gap-2 pb-3 mb-2 border-b border-white/10">
            <div className="w-8 h-8 rounded-full bg-[#4E84A6] flex items-center justify-center text-white text-sm font-semibold">{user.nombre.charAt(0).toUpperCase()}</div>
            <div><div className="text-white text-sm">{user.nombre}</div><div>{RoleBadge}</div></div>
          </div>
          {links.map((l) => (
            <button key={l.id} onClick={() => { setPage(l.id); setOpen(false); }}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${page === l.id ? "bg-[#4E84A6]/30 text-white" : "text-[#D0E5F2]/80"}`}>{l.label}</button>
          ))}
          <button onClick={onLogout} className="w-full text-left flex items-center gap-1.5 text-[#D0E5F2]/70 text-sm px-3 py-2.5"><LogOut size={14} /> Salir</button>
        </div>
      )}
    </header>
  );
}

// ─── Reproductor de video ───────────────────────────────────────────────────────

function VideoBlock({ url, title }: { url: string | null; title: string }) {
  if (!url) {
    return (
      <div className="w-full aspect-video rounded-xl bg-[#025373] flex flex-col items-center justify-center gap-2 border border-[#4E84A6]/30">
        <Video className="text-[#69A7BF]" size={28} />
        <p className="text-[#D0E5F2]/80 text-sm">Video próximamente</p>
      </div>
    );
  }
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]+)/);
  if (yt) {
    return <iframe className="w-full aspect-video rounded-xl border border-border" src={`https://www.youtube.com/embed/${yt[1]}`} title={title} allowFullScreen />;
  }
  if (/\.(mp4|mov|webm)(\?.*)?$/i.test(url) || url.includes("cloudinary")) {
    return <video className="w-full aspect-video rounded-xl border border-border bg-black" src={url} controls />;
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className="w-full aspect-video rounded-xl bg-[#025373] flex flex-col items-center justify-center gap-2 border border-[#4E84A6]/30 hover:opacity-90">
      <Video className="text-[#69A7BF]" size={28} />
      <span className="text-[#D0E5F2] text-sm underline">Abrir video</span>
    </a>
  );
}

// ─── Bloque de código con copiar ──────────────────────────────────────────────────

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ }
  };
  return (
    <div className="relative rounded-xl overflow-hidden border border-border bg-[#0c1f29]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#08161d] border-b border-white/10">
        <span className="text-[#69A7BF] text-xs font-mono">C++</span>
        <button onClick={copy} className="flex items-center gap-1.5 text-[#D0E5F2]/70 hover:text-white text-xs">
          {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed"><code className="font-mono text-[#e6edf3] whitespace-pre">{code}</code></pre>
    </div>
  );
}

// ─── Catálogo (clasificado por tipo, con tira de problemas) ───────────────────────

function CatalogPage({ problems, onOpen }: { problems: ApiProblem[]; onOpen: (p: ApiProblem) => void }) {
  const tipos = Array.from(new Set(problems.map((p) => p.tipo))).sort();
  const [activo, setActivo] = useState<string>("Todos");
  const visibles = activo === "Todos" ? tipos : [activo];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <section className="mb-8">
        <div className="bg-[#025373] rounded-2xl px-8 py-9 text-[#D0E5F2] relative overflow-hidden">
          <div className="absolute right-0 top-0 w-64 h-64 rounded-full bg-[#4E84A6]/20 -translate-y-16 translate-x-16" />
          <div className="relative z-10 max-w-2xl">
            <p className="text-[#69A7BF] text-sm font-medium tracking-widest uppercase mb-2">Banco de problemas</p>
            <h1 style={{ fontFamily: "'Fraunces', serif" }} className="text-3xl sm:text-4xl font-light text-white leading-snug mb-3">
              Problemas clasificados por tipo de algoritmo.
            </h1>
            <p className="text-[#D0E5F2]/70 text-sm leading-relaxed">
              Elige un tipo de algoritmo y resuelve su tira de problemas. Cada uno incluye código en C++, teoría y video.
            </p>
          </div>
        </div>
      </section>

      <div className="flex gap-2 flex-wrap mb-7">
        {["Todos", ...tipos].map((c) => (
          <button key={c} onClick={() => setActivo(c)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${activo === c ? "bg-primary text-primary-foreground border-primary" : "bg-white border-border text-muted-foreground hover:border-secondary hover:text-secondary"}`}>
            {c}
          </button>
        ))}
      </div>

      {problems.length === 0 && (
        <div className="bg-white rounded-2xl border border-border p-10 text-center text-muted-foreground">
          Aún no hay problemas cargados.
        </div>
      )}

      <div className="space-y-9">
        {visibles.map((tipo) => {
          const st = tipoStyle(tipo);
          const lista = problems.filter((p) => p.tipo === tipo);
          if (lista.length === 0) return null;
          return (
            <section key={tipo}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: st.color }}>{st.icon}</div>
                <h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-xl font-semibold text-foreground">{tipo}</h2>
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">{lista.length} {lista.length === 1 ? "problema" : "problemas"}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {lista.map((p) => (
                  <motion.button key={p.id} onClick={() => onOpen(p)} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }}
                    className="text-left bg-white rounded-2xl border border-border p-5 flex flex-col gap-3 group w-full">
                    <div className="flex items-start justify-between">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: st.color }}>{st.icon}</div>
                      {p.video_url ? <Video size={15} className="text-secondary" /> : null}
                    </div>
                    <h3 style={{ fontFamily: "'Fraunces', serif" }} className="text-base font-semibold text-foreground group-hover:text-secondary transition-colors leading-snug">{p.nombre}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed line-clamp-2">{p.teoria}</p>
                    <div className="flex items-center mt-auto pt-2 border-t border-border text-secondary text-sm font-medium">
                      Ver problema <ChevronRight size={15} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

// ─── Detalle de problema ───────────────────────────────────────────────────────────

function ProblemDetail({ problem, onBack }: { problem: ApiProblem; onBack: () => void }) {
  const st = tipoStyle(problem.tipo);
  const Sim = getSimulator(problem);
  const [showCode, setShowCode] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const sections = [
    { id: "sec-teoria", label: "Teoría", icon: <BookOpen size={15} /> },
    { id: "sec-video", label: "Video", icon: <Video size={15} /> },
    ...(Sim ? [{ id: "sec-sim", label: "Simulación", icon: <Activity size={15} /> }] : []),
    { id: "sec-codigo", label: "Código", icon: <Code2 size={15} /> },
  ];

  const goTo = (id: string) => {
    if (id === "sec-codigo") setShowCode(true);
    setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setFlash(id);
      setTimeout(() => setFlash(null), 1000);
    }, id === "sec-codigo" ? 80 : 0);
  };

  const secStyle = (id: string): React.CSSProperties => ({
    scrollMarginTop: 84,
    animation: flash === id ? "eduFlash 1s ease" : undefined,
  });

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`@keyframes eduFlash{0%{box-shadow:0 0 0 0 rgba(78,132,166,0)}25%{box-shadow:0 0 0 4px rgba(78,132,166,.75)}60%{box-shadow:0 0 0 4px rgba(78,132,166,.4)}100%{box-shadow:0 0 0 0 rgba(78,132,166,0)}}`}</style>

      {/* Menú de secciones, pegado a la derecha (solo en el detalle del problema) */}
      <nav className="hidden xl:flex fixed right-4 top-1/2 -translate-y-1/2 z-40 flex-col gap-0.5 bg-white/95 backdrop-blur border border-border rounded-2xl shadow-lg p-2">
        <span className="px-3 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Secciones</span>
        {sections.map((sec) => (
          <button key={sec.id} onClick={() => goTo(sec.id)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-muted transition-colors text-left">
            <span className="text-secondary">{sec.icon}</span> {sec.label}
          </button>
        ))}
      </nav>

      <button onClick={onBack} className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm mb-6"><ArrowLeft size={16} /> Volver al catálogo</button>
      <div className="flex flex-wrap items-start gap-4 mb-8">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: st.color }}>{st.icon}</div>
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium text-white" style={{ backgroundColor: st.color }}>{problem.tipo}</span>
          <h1 style={{ fontFamily: "'Fraunces', serif" }} className="text-3xl font-semibold text-foreground mt-1">{problem.nombre}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section id="sec-teoria" style={secStyle("sec-teoria")} className="bg-white rounded-2xl border border-border p-7 self-start">
          <div className="flex items-center gap-2 mb-4"><BookOpen size={18} className="text-secondary" /><h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-xl font-semibold text-foreground">Teoría</h2></div>
          <div className="space-y-3">
            {problem.teoria.split("\n").filter(Boolean).map((para, i) => (
              <p key={i} className="text-foreground/80 text-sm leading-relaxed">{para}</p>
            ))}
          </div>
        </section>
        <section id="sec-video" style={secStyle("sec-video")} className="bg-white rounded-2xl border border-border p-7 self-start">
          <div className="flex items-center gap-2 mb-4"><Video size={18} className="text-secondary" /><h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-xl font-semibold text-foreground">Video Explicativo</h2></div>
          <VideoBlock url={problem.video_url} title={problem.nombre} />
        </section>
      </div>

      {Sim && (
        <section id="sec-sim" style={secStyle("sec-sim")} className="bg-white rounded-2xl border border-border p-7 mt-6">
          <div className="flex items-center gap-2 mb-1"><Activity size={18} className="text-secondary" /><h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-xl font-semibold text-foreground">Simulación interactiva</h2></div>
          <p className="text-muted-foreground text-sm mb-5">Modifica los datos y pulsa Reproducir para ver el algoritmo paso a paso en tiempo real.</p>
          <Sim />
        </section>
      )}

      {/* Código (C++) — retráctil, al fondo */}
      <section id="sec-codigo" style={secStyle("sec-codigo")} className="bg-white rounded-2xl border border-border mt-6 overflow-hidden">
        <button onClick={() => setShowCode((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-7 py-5 text-left hover:bg-muted/40 transition-colors">
          <span className="flex items-center gap-2"><Code2 size={18} className="text-secondary" /><span style={{ fontFamily: "'Fraunces', serif" }} className="text-xl font-semibold text-foreground">Código (C++)</span></span>
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {showCode ? "Ocultar" : "Mostrar"}
            <ChevronDown size={18} className="transition-transform" style={{ transform: showCode ? "rotate(180deg)" : "none" }} />
          </span>
        </button>
        <AnimatePresence initial={false}>
          {showCode && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
              <div className="px-7 pb-7"><CodeBlock code={problem.codigo} /></div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </main>
  );
}

// ─── Panel de administración ────────────────────────────────────────────────────

const TIPOS_SUGERIDOS = ["Programación Dinámica", "Divide y Vencerás", "Ordenamiento", "Algoritmos Voraces", "Búsqueda", "Grafos"];

function AdminPage({ problems, reloadProblems, push }: {
  problems: ApiProblem[]; reloadProblems: () => void; push: (m: string, k?: "ok" | "err") => void;
}) {
  const [tab, setTab] = useState<"problemas" | "usuarios">("problemas");
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div className="flex items-center gap-2 mb-1"><ShieldCheck className="text-secondary" size={22} /><h1 style={{ fontFamily: "'Fraunces', serif" }} className="text-3xl font-semibold text-foreground">Administración</h1></div>
      <p className="text-muted-foreground text-sm mb-6">Gestiona los problemas del catálogo y los usuarios de la plataforma.</p>

      <div className="flex gap-2 mb-6">
        {([["problemas", "Problemas", <Code2 size={15} key="a" />], ["usuarios", "Usuarios", <Users size={15} key="b" />]] as const).map(([id, label, icon]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border ${tab === id ? "bg-primary text-primary-foreground border-primary" : "bg-white border-border text-muted-foreground"}`}>
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === "problemas" ? <AdminProblems problems={problems} reload={reloadProblems} push={push} /> : <AdminUsers push={push} />}
    </main>
  );
}

function AdminProblems({ problems, reload, push }: { problems: ApiProblem[]; reload: () => void; push: (m: string, k?: "ok" | "err") => void }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [creandoTipo, setCreandoTipo] = useState(false);
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState("");
  const [codigo, setCodigo] = useState("");
  const [teoria, setTeoria] = useState("");
  const [videoMode, setVideoMode] = useState<"url" | "file">("url");
  const [videoUrl, setVideoUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  // Categorías reutilizables: las de los problemas existentes + las sugeridas.
  const categorias = Array.from(new Set([...TIPOS_SUGERIDOS, ...problems.map((p) => p.tipo)])).sort();

  const resetForm = () => {
    setEditingId(null); setCreandoTipo(false); setNombre(""); setTipo(""); setCodigo(""); setTeoria("");
    setVideoUrl(""); setFile(null); setVideoMode("url");
  };

  const startEdit = (p: ApiProblem) => {
    setEditingId(p.id); setCreandoTipo(false); setNombre(p.nombre); setTipo(p.tipo); setCodigo(p.codigo); setTeoria(p.teoria);
    setVideoUrl(p.video_url || ""); setFile(null); setVideoMode("url");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre || !tipo || !codigo || !teoria) { push("Completa nombre, tipo, código y teoría.", "err"); return; }
    if (videoMode === "file" && !file) { push("Selecciona un archivo .mp4 o .mov.", "err"); return; }
    const fd = new FormData();
    fd.append("nombre", nombre); fd.append("tipo", tipo);
    fd.append("codigo", codigo); fd.append("teoria", teoria);
    if (videoMode === "file" && file) fd.append("video", file);
    else fd.append("video_url", videoUrl);
    try {
      setLoading(true);
      if (editingId != null) {
        await api.updateProblem(editingId, fd);
        push("Problema actualizado correctamente.", "ok");
      } else {
        await api.createProblem(fd);
        push("Problema agregado correctamente.", "ok");
      }
      resetForm();
      reload();
    } catch (err: any) { push(err.message, "err"); } finally { setLoading(false); }
  };

  const remove = async (p: ApiProblem) => {
    if (!confirm(`¿Eliminar "${p.nombre}"?`)) return;
    try {
      await api.deleteProblem(p.id);
      push("Problema eliminado.", "ok");
      if (editingId === p.id) resetForm();
      reload();
    } catch (err: any) { push(err.message, "err"); }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-6">
      <form onSubmit={submit} className={`bg-white rounded-2xl border p-6 space-y-4 h-fit ${editingId != null ? "border-secondary ring-1 ring-secondary/30" : "border-border"}`}>
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            {editingId != null ? <Pencil size={18} className="text-secondary" /> : <Plus size={18} className="text-secondary" />}
            <h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-lg font-semibold text-foreground">{editingId != null ? "Editar problema" : "Agregar problema"}</h2>
          </div>
          {editingId != null && (
            <button type="button" onClick={resetForm} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><XIcon size={13} /> Cancelar</button>
          )}
        </div>
        <Field label="Nombre del problema *" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Subsecuencia Común más Larga" />
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Tipo de algoritmo *</label>
          <select
            value={creandoTipo ? "__new__" : tipo}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "__new__") { setCreandoTipo(true); setTipo(""); }
              else { setCreandoTipo(false); setTipo(v); }
            }}
            className="w-full px-3 py-2.5 rounded-lg border border-border bg-input-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="" disabled>Selecciona una categoría…</option>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
            <option value="__new__">➕ Otra categoría…</option>
          </select>
          {creandoTipo && (
            <input value={tipo} onChange={(e) => setTipo(e.target.value)} placeholder="Nombre de la nueva categoría" autoFocus
              className="w-full mt-2 px-3 py-2.5 rounded-lg border border-border bg-input-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Código del problema (C++) *</label>
          <textarea value={codigo} onChange={(e) => setCodigo(e.target.value)} rows={7} placeholder="#include <bits/stdc++.h>…"
            className="w-full px-3 py-2.5 rounded-lg border border-border bg-input-background text-foreground text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Parte teórica *</label>
          <textarea value={teoria} onChange={(e) => setTeoria(e.target.value)} rows={4} placeholder="Explicación del problema y del algoritmo…"
            className="w-full px-3 py-2.5 rounded-lg border border-border bg-input-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Video explicativo</label>
          {editingId != null && <p className="text-xs text-muted-foreground mb-2">{videoUrl ? "Deja la URL para conservar el video, edítala para cambiarlo, o bórrala para quitarlo. También puedes subir un archivo nuevo." : "Sin video. Agrega una URL o sube un archivo."}</p>}
          <div className="flex gap-2 mb-2">
            <button type="button" onClick={() => setVideoMode("url")} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm border ${videoMode === "url" ? "bg-primary text-primary-foreground border-primary" : "bg-white border-border text-muted-foreground"}`}><Link2 size={14} /> Por URL</button>
            <button type="button" onClick={() => setVideoMode("file")} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm border ${videoMode === "file" ? "bg-primary text-primary-foreground border-primary" : "bg-white border-border text-muted-foreground"}`}><Upload size={14} /> Archivo</button>
          </div>
          {videoMode === "url" ? (
            <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/… o enlace del video"
              className="w-full px-3 py-2.5 rounded-lg border border-border bg-input-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          ) : (
            <>
              <input type="file" accept=".mp4,.mov,video/mp4,video/quicktime" onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-muted-foreground file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-primary file:text-primary-foreground file:text-sm" />
              <p className="text-xs text-muted-foreground mt-1">Formatos permitidos: .mp4 o .mov (máx. 100 MB).</p>
            </>
          )}
        </div>
        <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm disabled:opacity-50">{loading ? "Guardando…" : editingId != null ? "Guardar cambios" : "Agregar problema"}</button>
      </form>

      <div className="space-y-3">
        <h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-lg font-semibold text-foreground">Problemas existentes ({problems.length})</h2>
        {problems.map((p) => {
          const st = tipoStyle(p.tipo);
          return (
            <div key={p.id} className={`bg-white rounded-xl border p-4 flex items-center gap-3 ${editingId === p.id ? "border-secondary ring-1 ring-secondary/30" : "border-border"}`}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white flex-shrink-0" style={{ backgroundColor: st.color }}>{st.icon}</div>
              <div className="min-w-0 flex-1">
                <div className="font-medium text-foreground truncate">{p.nombre}</div>
                <div className="text-xs text-muted-foreground">{p.tipo}{p.video_url ? " · con video" : " · sin video"}</div>
              </div>
              <button onClick={() => startEdit(p)} className="p-2 rounded-lg text-secondary hover:bg-secondary/10" title="Editar"><Pencil size={16} /></button>
              <button onClick={() => remove(p)} className="p-2 rounded-lg text-destructive hover:bg-destructive/10" title="Eliminar"><Trash2 size={16} /></button>
            </div>
          );
        })}
        {problems.length === 0 && <p className="text-muted-foreground text-sm">No hay problemas todavía.</p>}
      </div>
    </div>
  );
}

function AdminUsers({ push }: { push: (m: string, k?: "ok" | "err") => void }) {
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<number | null>(null);
  const load = useCallback(() => {
    setLoading(true);
    api.listUsers().then((r) => setUsers(r.users)).catch((e) => push(e.message, "err")).finally(() => setLoading(false));
  }, [push]);
  useEffect(() => { load(); }, [load]);

  const recover = async (u: ApiUser) => {
    try {
      setSending(u.id);
      const r = await api.sendRecovery(u.id);
      push(r.devResetLink ? `(Modo prueba) Enlace: ${r.devResetLink}` : r.message, "ok");
    } catch (err: any) { push(err.message, "err"); } finally { setSending(null); }
  };

  return (
    <div className="bg-white rounded-2xl border border-border overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <h2 style={{ fontFamily: "'Fraunces', serif" }} className="text-lg font-semibold text-foreground">Usuarios registrados ({users.length})</h2>
        <button onClick={load} className="text-secondary text-sm flex items-center gap-1.5 hover:underline"><RefreshCw size={14} /> Actualizar</button>
      </div>
      {loading ? (
        <p className="p-6 text-muted-foreground text-sm">Cargando…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground border-b border-border bg-muted/30">
                <th className="px-5 py-3 font-medium">Nombre</th>
                <th className="px-5 py-3 font-medium">Correo</th>
                <th className="px-5 py-3 font-medium">Rol</th>
                <th className="px-5 py-3 font-medium">Verificado</th>
                <th className="px-5 py-3 font-medium text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 text-foreground">{u.nombre}</td>
                  <td className="px-5 py-3 text-muted-foreground">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${u.role === "admin" ? "bg-[#735E51] text-white" : "bg-[#4E84A6] text-white"}`}>{u.role === "admin" ? "Admin" : "Usuario"}</span>
                  </td>
                  <td className="px-5 py-3">{u.email_verified ? <Check size={16} className="text-green-600" /> : <X size={16} className="text-muted-foreground" />}</td>
                  <td className="px-5 py-3 text-right">
                    <button onClick={() => recover(u)} disabled={sending === u.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-white text-xs font-medium hover:opacity-90 disabled:opacity-50">
                      <KeyRound size={13} /> {sending === u.id ? "Enviando…" : "Recuperar cuenta"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── App raíz ───────────────────────────────────────────────────────────────────

interface Route { name: "app" | "verify" | "reset"; token?: string }
function parseHash(): Route {
  const h = window.location.hash.replace(/^#/, "");
  const [path, qs] = h.split("?");
  const params = new URLSearchParams(qs || "");
  if (path === "/verificar") return { name: "verify", token: params.get("token") || "" };
  if (path === "/restablecer") return { name: "reset", token: params.get("token") || "" };
  return { name: "app" };
}

export default function App() {
  const { push, node: toastNode } = useToasts();
  const [route, setRoute] = useState<Route>(parseHash());
  const [user, setUser] = useState<ApiUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [page, setPage] = useState<Page>("catalog");
  const [problems, setProblems] = useState<ApiProblem[]>([]);
  const [selected, setSelected] = useState<ApiProblem | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Sesión persistente: si hay token, recupera el usuario.
  useEffect(() => {
    const token = getToken();
    if (!token) { setBooting(false); return; }
    api.me().then((r) => setUser(r.user)).catch(() => setToken(null)).finally(() => setBooting(false));
  }, []);

  const loadProblems = useCallback(() => {
    api.listProblems().then((r) => setProblems(r.problems)).catch((e) => push(e.message, "err"));
  }, [push]);

  useEffect(() => { if (user) loadProblems(); }, [user, loadProblems]);

  const goApp = () => { window.location.hash = ""; setRoute({ name: "app" }); };

  const logout = () => { setToken(null); setUser(null); setPage("catalog"); setSelected(null); };

  // Rutas de enlace por correo (funcionan con o sin sesión).
  if (route.name === "verify") return <>{toastNode}<VerifyPage token={route.token || ""} onDone={goApp} /></>;
  if (route.name === "reset") return <>{toastNode}<ResetPage token={route.token || ""} onDone={goApp} push={push} /></>;

  if (booting) return <div className="min-h-screen flex items-center justify-center bg-[#e8f4fb] text-[#025373]">Cargando…</div>;

  if (!user) return <>{toastNode}<AuthPage onLogin={(u) => setUser(u)} push={push} /></>;

  return (
    <div className="min-h-screen bg-background" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {toastNode}
      <Navbar page={page} setPage={(p) => { setPage(p); if (p !== "problem") setSelected(null); }} user={user} onLogout={logout} />
      <motion.div key={page + (selected?.id ?? "")} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
        {page === "catalog" && <CatalogPage problems={problems} onOpen={(p) => { setSelected(p); setPage("problem"); }} />}
        {page === "problem" && selected && <ProblemDetail problem={selected} onBack={() => { setPage("catalog"); setSelected(null); }} />}
        {page === "admin" && user.role === "admin" && <AdminPage problems={problems} reloadProblems={loadProblems} push={push} />}
      </motion.div>
    </div>
  );
}
