import { useState, useEffect, useMemo, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, SkipForward, Dices } from "lucide-react";
import type { ApiProblem } from "./api";

// ════════════════════════════════════════════════════════════════════════════════
//  Framework compartido: stepper, controles, paneles (memoria, código, historial)
// ════════════════════════════════════════════════════════════════════════════════

function useStepper(total: number, resetKey: string, speed = 1000) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setI(0); setPlaying(false); }, [resetKey]);
  useEffect(() => {
    if (!playing) return;
    if (i >= total - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setI((x) => Math.min(total - 1, x + 1)), speed);
    return () => clearTimeout(t);
  }, [playing, i, total, speed]);
  return { i, setI, playing, setPlaying };
}

type Stepper = ReturnType<typeof useStepper>;

function Controls({ s, total }: { s: Stepper; total: number }) {
  const btn = "p-2 rounded-lg border border-border bg-white hover:bg-muted transition-colors disabled:opacity-40";
  return (
    <div className="flex items-center gap-2 justify-center flex-wrap mt-3">
      <button className={btn} title="Reiniciar" onClick={() => { s.setI(0); s.setPlaying(false); }}><RotateCcw size={15} /></button>
      <button className={btn} disabled={s.i === 0} onClick={() => s.setI(Math.max(0, s.i - 1))}><ChevronLeft size={15} /> </button>
      <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-1.5 hover:opacity-90"
        onClick={() => s.setPlaying(!s.playing)}>
        {s.playing ? <Pause size={14} /> : <Play size={14} />} {s.playing ? "Pausar" : "Auto"}
      </button>
      <span className="font-mono text-sm text-muted-foreground min-w-[64px] text-center">{total ? s.i + 1 : 0} / {total}</span>
      <button className={btn} disabled={s.i >= total - 1} onClick={() => s.setI(Math.min(total - 1, s.i + 1))}><ChevronRight size={15} /></button>
      <button className={btn} title="Ir al final" onClick={() => { s.setI(total - 1); s.setPlaying(false); }}><SkipForward size={15} /></button>
    </div>
  );
}

function InputRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-2 mt-3 justify-center">{children}</div>;
}

function TextInput({ label, value, onChange, w = "w-56" }: { label: string; value: string; onChange: (v: string) => void; w?: string }) {
  return (
    <div className={w}>
      <label className="block text-[11px] font-medium text-muted-foreground mb-1">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-border bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
    </div>
  );
}

function RandomBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="px-3 py-2 rounded-lg border border-border bg-white text-sm flex items-center gap-1.5 hover:bg-muted">
      <Dices size={15} /> Aleatorio
    </button>
  );
}

function MemoryPanel({ vars }: { vars: [string, string][] }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">Variables en memoria</p>
      <div className="grid grid-cols-2 gap-2">
        {vars.map(([k, v], i) => (
          <div key={i} className="bg-[#f0f8fd] border border-border rounded-lg px-3 py-2">
            <span className="block text-[10px] text-muted-foreground mb-0.5">{k}</span>
            <motion.span key={v} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="font-mono text-sm text-[#025373] break-all">{v}</motion.span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CodePanel({ code, active }: { code: string[]; active: number }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Código C++ en ejecución</p>
      <div className="rounded-lg overflow-hidden bg-[#0c1f29] py-2 text-[12.5px] font-mono leading-relaxed">
        {code.map((line, i) => {
          const on = active === i + 1;
          return (
            <div key={i} className="px-3 transition-colors duration-200" style={{
              background: on ? "rgba(105,167,191,0.22)" : "transparent",
              color: on ? "#ffe08a" : "#9fb3c8",
              borderLeft: `3px solid ${on ? "#f59e0b" : "transparent"}`,
              fontWeight: on ? 600 : 400,
            }}>
              <span className="text-[#4b6577] mr-2 select-none">{String(i + 1).padStart(2, "0")}</span>
              <span className="whitespace-pre">{line}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LogPanel({ logs }: { logs: string[] }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Historial de operaciones</p>
      <div className="rounded-lg bg-[#0c1f29] p-3 font-mono text-[12px] text-[#7ee0b8] h-[140px] overflow-y-auto whitespace-pre-line flex flex-col-reverse">
        <div>{logs.length ? logs.map((l, i) => <div key={i} className="py-0.5">{l}</div>) : "Esperando inicio…"}</div>
      </div>
    </div>
  );
}

function SimLayout({ inputs, viz, msg, vars, code, activeLine, logs, s, total }: {
  inputs: ReactNode; viz: ReactNode; msg: string; vars: [string, string][];
  code: string[]; activeLine: number; logs: string[]; s: Stepper; total: number;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div>
        <div className="bg-[#f0f8fd] rounded-xl border border-border p-4 min-h-[260px] flex items-center justify-center overflow-hidden">{viz}</div>
        <InputRow>{inputs}</InputRow>
        <div className="mt-3 text-sm leading-relaxed text-foreground bg-[#D0E5F2]/40 border border-border rounded-lg px-4 py-3 min-h-[64px]">
          <AnimatePresence mode="wait">
            <motion.p key={msg} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>{msg}</motion.p>
          </AnimatePresence>
        </div>
        <Controls s={s} total={total} />
      </div>
      <div className="space-y-4">
        <MemoryPanel vars={vars} />
        <CodePanel code={code} active={activeLine} />
        <LogPanel logs={logs} />
      </div>
    </div>
  );
}

const SPRING = { type: "spring" as const, stiffness: 480, damping: 32 };

// Caja animada reutilizable
function Box({ children, bg, border, color = "#025373", size = 46, dashed = false }: {
  children?: ReactNode; bg: string; border: string; color?: string; size?: number; dashed?: boolean;
}) {
  return (
    <motion.div layout transition={SPRING}
      className="flex items-center justify-center rounded-lg font-mono text-sm font-semibold"
      style={{ width: size, height: size, background: bg, color, border: `2px ${dashed ? "dashed" : "solid"} ${border}` }}>
      {children}
    </motion.div>
  );
}

function logsUpTo(steps: any[], i: number): string[] {
  const out: string[] = [];
  for (let k = 0; k <= i && k < steps.length; k++) if (steps[k].log) out.push(steps[k].log);
  return out;
}

const randInts = (n: number, max: number) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * max));

// ════════════════════════════════════════════════════════════════════════════════
//  1. LIS — Programación Dinámica
// ════════════════════════════════════════════════════════════════════════════════

const LIS_CODE = [
  "int lisLength(vector<int>& arr) {",
  "    vector<int> tails;",
  "    for (int x : arr) {",
  "        auto it = lower_bound(tails..., x);",
  "        if (it == tails.end())",
  "            tails.push_back(x);",
  "        else",
  "            *it = x;",
  "    }",
  "    return tails.size();",
  "}",
];

function buildLIS(arr: number[]) {
  const steps: any[] = [];
  const tails: number[] = [];
  steps.push({ tails: [], idx: -1, x: null, pos: -1, line: 2, type: "init",
    msg: "Iniciamos con el arreglo auxiliar 'tails' vacío.", log: "[init] tails = []",
    vars: () => [["x", "--"], ["i", "--"], ["tails", "[]"], ["longitud", "0"]] });
  arr.forEach((x, idx) => {
    let lo = 0, hi = tails.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (tails[m] < x) lo = m + 1; else hi = m; }
    const pos = lo;
    steps.push({ tails: [...tails], idx, x, pos: -1, line: 3, type: "for",
      msg: `Tomamos el siguiente elemento del arreglo: x = ${x}.`, log: `[for] x = ${x}`,
      vars: () => [["x", String(x)], ["i", "--"], ["tails", `[${tails.join(", ")}]`], ["longitud", String(tails.length)]] });
    steps.push({ tails: [...tails], idx, x, pos, line: 4, type: "bisect",
      msg: `Búsqueda binaria: ${x} debería ir en el índice i = ${pos}.`, log: `[busca] lower_bound(${x}) = ${pos}`,
      vars: () => [["x", String(x)], ["i", String(pos)], ["tails", `[${tails.join(", ")}]`], ["longitud", String(tails.length)]] });
    if (pos === tails.length) {
      tails.push(x);
      steps.push({ tails: [...tails], idx, x, pos, line: 6, type: "append",
        msg: `i == tamaño de tails: ${x} es mayor que todos los finales. ¡La LIS crece! Se agrega al final.`,
        log: `[crece] push(${x}) → [${tails.join(", ")}]`,
        vars: () => [["x", String(x)], ["i", String(pos)], ["tails", `[${tails.join(", ")}]`], ["longitud", String(tails.length)]] });
    } else {
      const old = tails[pos]; tails[pos] = x;
      steps.push({ tails: [...tails], idx, x, pos, line: 8, type: "replace",
        msg: `Reemplazamos ${old} por ${x} en la posición ${pos}. No alarga la secuencia, pero deja mejor margen futuro.`,
        log: `[optimiza] tails[${pos}] = ${x} → [${tails.join(", ")}]`,
        vars: () => [["x", String(x)], ["i", String(pos)], ["tails", `[${tails.join(", ")}]`], ["longitud", String(tails.length)]] });
    }
  });
  steps.push({ tails: [...tails], idx: -1, x: null, pos: -1, line: 10, type: "done",
    msg: `Algoritmo terminado. La longitud de tails (${tails.length}) es la LIS.`, log: `[fin] LIS = ${tails.length}`,
    vars: () => [["x", "--"], ["i", "--"], ["tails", `[${tails.join(", ")}]`], ["longitud", String(tails.length)]] });
  return steps;
}

function LISsim() {
  const [txt, setTxt] = useState("5, 1, 4, 2, 3");
  const arr = useMemo(() => txt.split(/[\s,]+/).map(Number).filter((n) => !isNaN(n)).slice(0, 14), [txt]);
  const steps = useMemo(() => buildLIS(arr), [arr]);
  const s = useStepper(steps.length, txt);
  const cur = steps[s.i];
  return (
    <SimLayout s={s} total={steps.length} msg={cur.msg} vars={cur.vars()} code={LIS_CODE} activeLine={cur.line} logs={logsUpTo(steps, s.i)}
      inputs={<>
        <TextInput label="arr =" value={txt} onChange={setTxt} />
        <RandomBtn onClick={() => setTxt(randInts(6 + Math.floor(Math.random() * 3), 20).join(", "))} />
      </>}
      viz={
        <div className="w-full space-y-6">
          <div>
            <p className="text-[11px] text-muted-foreground text-center mb-2">Arreglo original</p>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {arr.map((v, i) => (
                <Box key={i} bg={i === cur.idx ? "#69A7BF" : "#fff"} border={i === cur.idx ? "#025373" : "#cfe0ec"} color={i === cur.idx ? "#fff" : "#025373"}>{v}</Box>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground text-center mb-2">tails — longitud actual de la LIS = {cur.tails.length}</p>
            <div className="flex flex-wrap gap-1.5 justify-center min-h-[46px]">
              <AnimatePresence>
                {cur.tails.map((v: number, i: number) => (
                  <motion.div key={i} layout initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={SPRING}>
                    <Box bg={i === cur.pos ? "#4E84A6" : "#D0E5F2"} border="#4E84A6" color={i === cur.pos ? "#fff" : "#025373"}>{v}</Box>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      } />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  2. LCS — Programación Dinámica
// ════════════════════════════════════════════════════════════════════════════════

const LCS_CODE = [
  "int lcs(string& A, string& B) {",
  "  vector<vector<int>> dp(m+1, ...);",
  "  for (int i = 1; i <= m; i++)",
  "    for (int j = 1; j <= n; j++)",
  "      if (A[i-1] == B[j-1])",
  "        dp[i][j] = dp[i-1][j-1] + 1;",
  "      else",
  "        dp[i][j] = max(dp[i-1][j],",
  "                       dp[i][j-1]);",
  "  return dp[m][n];",
  "}",
];

function buildLCS(A: string, B: string) {
  const m = A.length, n = B.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const steps: any[] = [{ dp: dp.map((r) => [...r]), i: 0, j: 0, match: false, line: 2, path: [], type: "start",
    msg: "Matriz dp inicializada en 0. Se llena celda por celda.", log: "[init] dp = 0",
    vars: () => [["i", "--"], ["j", "--"], ["m × n", `${m} × ${n}`], ["LCS", "0"]] }];
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    const match = A[i - 1] === B[j - 1];
    dp[i][j] = match ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    steps.push({ dp: dp.map((r) => [...r]), i, j, match, line: match ? 6 : 8, path: [], type: "fill",
      msg: match ? `dp[${i}][${j}]: '${A[i - 1]}' coincide → diagonal + 1 = ${dp[i][j]}.` : `dp[${i}][${j}]: sin coincidencia → max(arriba, izquierda) = ${dp[i][j]}.`,
      log: `dp[${i}][${j}] = ${dp[i][j]}${match ? "  ✓ match" : ""}`,
      vars: () => [["i", String(i)], ["j", String(j)], ["A[i],B[j]", `${A[i - 1]},${B[j - 1]}`], ["dp[i][j]", String(dp[i][j])]] });
  }
  let i = m, j = n; const path: string[] = [];
  while (i > 0 && j > 0) { if (A[i - 1] === B[j - 1]) { path.push(i + "," + j); i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--; }
  steps.push({ dp: dp.map((r) => [...r]), i: -1, j: -1, match: false, line: 10, path, type: "done",
    msg: `Longitud de la LCS = ${dp[m][n]}. Las celdas resaltadas trazan la subsecuencia.`, log: `[fin] LCS = ${dp[m][n]}`,
    vars: () => [["i", "--"], ["j", "--"], ["m × n", `${m} × ${n}`], ["LCS", String(dp[m][n])]] });
  return steps;
}

function LCSsim() {
  const [a, setA] = useState("AGGTAB");
  const [b, setB] = useState("GXTXAYB");
  const A = a.toUpperCase().slice(0, 8), B = b.toUpperCase().slice(0, 8);
  const steps = useMemo(() => buildLCS(A, B), [A, B]);
  const s = useStepper(steps.length, A + "|" + B);
  const cur = steps[s.i];
  const pathSet = new Set(cur.path as string[]);
  const rnd = () => { const L = "ABCD"; const g = (k: number) => Array.from({ length: k }, () => L[Math.floor(Math.random() * 4)]).join(""); setA(g(5 + Math.floor(Math.random() * 2))); setB(g(5 + Math.floor(Math.random() * 2))); };
  return (
    <SimLayout s={s} total={steps.length} msg={cur.msg} vars={cur.vars()} code={LCS_CODE} activeLine={cur.line} logs={logsUpTo(steps, s.i)}
      inputs={<><TextInput label="A =" value={a} onChange={setA} w="w-32" /><TextInput label="B =" value={b} onChange={setB} w="w-32" /><RandomBtn onClick={rnd} /></>}
      viz={
        <div className="overflow-x-auto w-full flex justify-center">
          <table className="border-collapse">
            <tbody>
              <tr>
                <td className="w-8 h-8" /><td className="w-8 h-8 text-center text-[11px] font-mono text-muted-foreground">∅</td>
                {B.split("").map((c, j) => <td key={j} className="w-8 h-8 text-center font-mono font-bold text-secondary">{c}</td>)}
              </tr>
              {Array.from({ length: A.length + 1 }).map((_, i) => (
                <tr key={i}>
                  <td className="w-8 h-8 text-center font-mono font-bold text-secondary">{i === 0 ? "∅" : A[i - 1]}</td>
                  {(cur.dp[i] as number[]).map((v, j) => {
                    const isCur = cur.i === i && cur.j === j;
                    const inPath = pathSet.has(i + "," + j);
                    let bg = "#fff", color = "#025373", bd = "#e2e8f0";
                    if (inPath) { bg = "#4E84A6"; color = "#fff"; bd = "#025373"; }
                    else if (isCur) { bg = cur.match ? "#69A7BF" : "#D0E5F2"; bd = "#025373"; }
                    return (
                      <td key={j} className="p-0">
                        <motion.div animate={{ scale: isCur ? 1.12 : 1 }} transition={{ duration: 0.18 }}
                          className="w-8 h-8 flex items-center justify-center font-mono text-[13px] border"
                          style={{ background: bg, color, borderColor: bd }}>{v}</motion.div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      } />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  3. Mezcla de colores — Programación Dinámica (intervalos)
// ════════════════════════════════════════════════════════════════════════════════

const MIX_CODE = [
  "int resolver(int i, int j) {",
  "  if (i == j) return 0;",
  "  int best = INF;",
  "  for (int k = i; k < j; k++) {",
  "    int c = dp[i][k] + dp[k+1][j]",
  "          + color(i,k)*color(k+1,j);",
  "    best = min(best, c);",
  "  }",
  "  return dp[i][j] = best;",
  "}",
];

function buildMix(arr: number[]) {
  const n = arr.length;
  const pre = [0]; for (const v of arr) pre.push(pre[pre.length - 1] + v);
  const color = (i: number, j: number) => (pre[j + 1] - pre[i]) % 100;
  const dp = Array.from({ length: n }, () => new Array(n).fill(0));
  const steps: any[] = [{ dp: dp.map((r) => [...r]), i: -1, j: -1, k: -1, line: 2, type: "start",
    msg: "Diagonal en 0 (una sola mezcla no produce humo). Se llena por longitud de intervalo.", log: "[init] dp diagonal = 0",
    vars: () => [["n", String(n)], ["i,j", "--"], ["k", "--"], ["best", "--"]] }];
  for (let len = 2; len <= n; len++) for (let i = 0; i + len - 1 < n; i++) {
    const j = i + len - 1; let best = Infinity, bk = -1;
    for (let k = i; k < j; k++) { const c = dp[i][k] + dp[k + 1][j] + color(i, k) * color(k + 1, j); if (c < best) { best = c; bk = k; } }
    dp[i][j] = best;
    steps.push({ dp: dp.map((r) => [...r]), i, j, k: bk, line: 9, type: "fill",
      msg: `dp[${i}][${j}] = ${best}. Mejor corte en k = ${bk}.`, log: `dp[${i}][${j}] = ${best} (k=${bk})`,
      vars: () => [["n", String(n)], ["i,j", `${i},${j}`], ["k*", String(bk)], ["best", String(best)]] });
  }
  steps.push({ dp: dp.map((r) => [...r]), i: -1, j: -1, k: -1, line: 9, type: "done",
    msg: `Humo mínimo total = ${dp[0][n - 1]}.`, log: `[fin] humo = ${dp[0][n - 1]}`,
    vars: () => [["n", String(n)], ["i,j", "--"], ["k", "--"], ["resultado", String(dp[0][n - 1])]] });
  return steps;
}

function MixSim() {
  const [txt, setTxt] = useState("40 60 20 50");
  const arr = useMemo(() => txt.split(/[\s,]+/).map(Number).filter((x) => !isNaN(x)).slice(0, 7), [txt]);
  const steps = useMemo(() => buildMix(arr), [arr]);
  const s = useStepper(steps.length, txt);
  const cur = steps[s.i]; const n = arr.length;
  return (
    <SimLayout s={s} total={steps.length} msg={cur.msg} vars={cur.vars()} code={MIX_CODE} activeLine={cur.line} logs={logsUpTo(steps, s.i)}
      inputs={<><TextInput label="mezclas =" value={txt} onChange={setTxt} /><RandomBtn onClick={() => setTxt(randInts(4 + Math.floor(Math.random() * 2), 80).join(" "))} /></>}
      viz={
        <div className="w-full space-y-5">
          <div className="flex flex-wrap gap-1.5 justify-center">
            {arr.map((v, i) => (
              <Box key={i} bg={cur.i <= i && i <= cur.j && cur.i >= 0 ? "#D0E5F2" : "#fff"} border={(i === cur.i || i === cur.j) ? "#025373" : "#cfe0ec"}>{v}</Box>
            ))}
          </div>
          <div className="overflow-x-auto flex justify-center">
            <table className="border-collapse">
              <tbody>
                <tr><td className="w-8 h-7" />{Array.from({ length: n }).map((_, j) => <td key={j} className="w-9 h-7 text-center text-[10px] font-mono text-secondary font-bold">j{j}</td>)}</tr>
                {Array.from({ length: n }).map((_, i) => (
                  <tr key={i}>
                    <td className="w-8 h-7 text-center text-[10px] font-mono text-secondary font-bold">i{i}</td>
                    {Array.from({ length: n }).map((_, j) => {
                      const valid = j >= i, isCur = cur.i === i && cur.j === j;
                      return (
                        <td key={j} className="p-0">
                          <motion.div animate={{ scale: isCur ? 1.15 : 1 }} transition={{ duration: 0.18 }}
                            className="w-9 h-7 flex items-center justify-center font-mono text-[11px] border"
                            style={{ background: !valid ? "transparent" : isCur ? "#4E84A6" : (cur.dp[i][j] || i === j ? "#f0f8fd" : "#fff"), color: isCur ? "#fff" : "#025373", borderColor: valid ? "#e2e8f0" : "transparent" }}>
                            {valid ? cur.dp[i][j] : ""}</motion.div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      } />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  4. Generación recursiva de líneas — Divide y Vencerás
// ════════════════════════════════════════════════════════════════════════════════

const LINES_CODE = [
  "void procesa(int izq, int der) {",
  "  if (izq >= der) return;",
  "  int med = (izq + der) / 2;",
  "  int xMed = pts[med].x;",
  "  procesa(izq, med);",
  "  procesa(med + 1, der);",
  "  for (int i = izq; i <= der; i++)",
  "    if (pts[i].x != xMed)",
  "      res.push_back({xMed, pts[i].y});",
  "}",
];

function buildLines(raw: { x: number; y: number }[]) {
  const pts = [...raw].sort((p, q) => p.x - q.x || p.y - q.y);
  const res = [...pts];
  const steps: any[] = [{ res: res.map((p) => ({ ...p })), range: null, xMed: null, added: [], line: 1, type: "start",
    msg: `${pts.length} puntos ordenados por x. Se procesan dividiendo a la mitad.`, log: "[init] puntos ordenados",
    vars: () => [["n", String(pts.length)], ["xMed", "--"], ["rango", "--"], ["puntos", String(res.length)]] }];
  function procesa(izq: number, der: number) {
    if (izq >= der) return;
    const med = (izq + der) >> 1, xMed = pts[med].x;
    procesa(izq, med); procesa(med + 1, der);
    const added: any[] = [];
    for (let i = izq; i <= der; i++) { if (pts[i].x === xMed) continue; const np = { x: xMed, y: pts[i].y }; res.push(np); added.push(np); }
    steps.push({ res: res.map((p) => ({ ...p })), range: [izq, der], xMed, added, line: 9, type: "combine",
      msg: `Combinando rango [${izq}, ${der}]: se proyectan ${added.length} puntos sobre x = ${xMed}.`, log: `[combina] x=${xMed}, +${added.length} pts`,
      vars: () => [["n", String(pts.length)], ["xMed", String(xMed)], ["rango", `[${izq},${der}]`], ["puntos", String(res.length)]] });
  }
  procesa(0, pts.length - 1);
  steps.push({ res: res.map((p) => ({ ...p })), range: null, xMed: null, added: [], line: 10, type: "done",
    msg: "Recursión completa. Los puntos azul claro fueron generados al combinar.", log: `[fin] ${res.length} puntos`,
    vars: () => [["n", String(pts.length)], ["xMed", "--"], ["rango", "--"], ["puntos", String(res.length)]] });
  return { steps, pts };
}

function LinesSim() {
  const [txt, setTxt] = useState("0,0 2,2 1,1 3,3 1,3");
  const pts = useMemo(() => txt.trim().split(/\s+/).map((p) => { const [x, y] = p.split(",").map(Number); return { x, y }; }).filter((p) => !isNaN(p.x) && !isNaN(p.y)).slice(0, 10), [txt]);
  const { steps, pts: sorted } = useMemo(() => buildLines(pts), [pts]);
  const s = useStepper(steps.length, txt);
  const cur = steps[s.i];
  const xs = sorted.map((p) => p.x), ys = sorted.map((p) => p.y);
  const minX = Math.min(0, ...xs), maxX = Math.max(1, ...xs), minY = Math.min(0, ...ys), maxY = Math.max(1, ...ys);
  const W = 380, H = 230, pad = 28;
  const sx = (x: number) => pad + ((x - minX) / (maxX - minX || 1)) * (W - 2 * pad);
  const sy = (y: number) => H - pad - ((y - minY) / (maxY - minY || 1)) * (H - 2 * pad);
  const addedSet = new Set(cur.added.map((p: any) => p.x + "," + p.y));
  const rnd = () => { const k = 5 + Math.floor(Math.random() * 3); setTxt(Array.from({ length: k }, () => `${Math.floor(Math.random() * 6)},${Math.floor(Math.random() * 6)}`).join(" ")); };
  return (
    <SimLayout s={s} total={steps.length} msg={cur.msg} vars={cur.vars()} code={LINES_CODE} activeLine={cur.line} logs={logsUpTo(steps, s.i)}
      inputs={<><TextInput label="puntos x,y =" value={txt} onChange={setTxt} /><RandomBtn onClick={rnd} /></>}
      viz={
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[420px]" style={{ background: "#fff", borderRadius: 8, border: "1px solid #e2e8f0" }}>
          <AnimatePresence>
            {cur.xMed != null && (
              <motion.line key={"div" + cur.xMed + s.i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                x1={sx(cur.xMed)} y1={pad} x2={sx(cur.xMed)} y2={H - pad} stroke="#735E51" strokeWidth={2} strokeDasharray="4 3" />
            )}
          </AnimatePresence>
          {(cur.res as { x: number; y: number }[]).map((p, idx) => {
            const added = addedSet.has(p.x + "," + p.y);
            return <motion.circle key={idx} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={SPRING}
              cx={sx(p.x)} cy={sy(p.y)} r={added ? 6 : 4.5} fill={added ? "#4E84A6" : "#025373"} opacity={added ? 1 : 0.5} stroke="#fff" strokeWidth={1} />;
          })}
        </svg>
      } />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  5. Selección de los K mayores — Ordenamiento
// ════════════════════════════════════════════════════════════════════════════════

const TOPK_CODE = [
  "sort(cand.begin(), cand.end(),",
  "  [](auto&a, auto&b){ return a.v > b.v; });",
  "for (int i = 0; i < K; i++)",
  "  idx.push_back(cand[i].second);",
  "sort(idx.begin(), idx.end());",
];

function buildTopK(vals: number[], K: number) {
  const a = vals.map((v, i) => ({ v, idx: i + 1 }));
  const steps: any[] = [{ a: a.map((o) => ({ ...o })), cmp: null, sorted: -1, sel: [], line: 1, type: "start",
    msg: "Cada barra guarda su índice original (#). Se ordena de mayor a menor.", log: "[init]",
    vars: () => [["n", String(a.length)], ["K", String(K)], ["comparando", "--"], ["ordenados", "0"]] }];
  for (let i = 0; i < a.length - 1; i++) {
    let mx = i;
    for (let j = i + 1; j < a.length; j++) {
      steps.push({ a: a.map((o) => ({ ...o })), cmp: [mx, j], sorted: i - 1, sel: [], line: 2, type: "cmp",
        msg: `Buscando el mayor para la posición ${i}: comparamos ${a[mx].v} y ${a[j].v}.`, log: `cmp ${a[mx].v} vs ${a[j].v}`,
        vars: () => [["n", String(a.length)], ["K", String(K)], ["comparando", `${a[mx].v},${a[j].v}`], ["ordenados", String(i)]] });
      if (a[j].v > a[mx].v) mx = j;
    }
    if (mx !== i) { const t = a[i]; a[i] = a[mx]; a[mx] = t; }
    steps.push({ a: a.map((o) => ({ ...o })), cmp: null, sorted: i, sel: [], line: 2, type: "placed",
      msg: `${a[i].v} queda fijo en la posición ${i}.`, log: `fija pos ${i} = ${a[i].v}`,
      vars: () => [["n", String(a.length)], ["K", String(K)], ["comparando", "--"], ["ordenados", String(i + 1)]] });
  }
  const top = a.slice(0, K).map((o) => o.idx).sort((x, y) => x - y);
  steps.push({ a: a.map((o) => ({ ...o })), cmp: null, sorted: a.length - 1, sel: top, line: 5, type: "done",
    msg: `Top ${K} → índices originales en orden ascendente: ${top.join(", ")}.`, log: `[fin] índices = ${top.join(", ")}`,
    vars: () => [["n", String(a.length)], ["K", String(K)], ["seleccion", `[${top.join(", ")}]`], ["ordenados", String(a.length)]] });
  return steps;
}

function TopKSim() {
  const [txt, setTxt] = useState("50 10 30 90 70 20");
  const [kTxt, setKTxt] = useState("3");
  const vals = useMemo(() => txt.split(/[\s,]+/).map(Number).filter((n) => !isNaN(n)).slice(0, 10), [txt]);
  const K = Math.max(1, Math.min(vals.length || 1, parseInt(kTxt) || 1));
  const steps = useMemo(() => buildTopK(vals, K), [vals, K]);
  const s = useStepper(steps.length, txt + "|" + K);
  const cur = steps[s.i]; const maxV = Math.max(1, ...vals);
  return (
    <SimLayout s={s} total={steps.length} msg={cur.msg} vars={cur.vars()} code={TOPK_CODE} activeLine={cur.line} logs={logsUpTo(steps, s.i)}
      inputs={<><TextInput label="valores =" value={txt} onChange={setTxt} /><TextInput label="K" value={kTxt} onChange={setKTxt} w="w-16" /><RandomBtn onClick={() => setTxt(randInts(6 + Math.floor(Math.random() * 3), 99).join(" "))} /></>}
      viz={
        <div className="w-full">
          <div className="flex items-end gap-2 h-44 justify-center">
            {(cur.a as { v: number; idx: number }[]).map((o, pos) => {
              const isCmp = cur.cmp && (pos === cur.cmp[0] || pos === cur.cmp[1]);
              const isSorted = pos <= cur.sorted;
              const selected = cur.type === "done" && pos < cur.sel.length;
              let bg = "#D0E5F2";
              if (selected) bg = "#025373"; else if (isSorted) bg = "#4E84A6"; else if (isCmp) bg = "#69A7BF";
              return (
                <motion.div key={o.idx} layout transition={SPRING} className="flex flex-col items-center gap-1 flex-1 min-w-0 max-w-[52px]">
                  <span className="text-[10px] font-mono text-foreground/60">{o.v}</span>
                  <motion.div className="w-full rounded-t" animate={{ height: `${Math.max(10, (o.v / maxV) * 130)}px`, background: bg }} transition={{ duration: 0.3 }} style={{ outline: isCmp ? "2px solid #025373" : "none" }} />
                  <span className="text-[9px] font-mono text-muted-foreground">#{o.idx}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      } />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  6. Cobertura mínima de un segmento — Algoritmos Voraces
// ════════════════════════════════════════════════════════════════════════════════

const COVER_CODE = [
  "sort(seg.begin(), seg.end(),",
  "  [](auto&a,auto&b){return a.L < b.L;});",
  "while (cubierto < M) {",
  "  int maxR = cubierto, best = -1;",
  "  while (k < n && seg[k].L <= cubierto) {",
  "    if (seg[k].R > maxR)",
  "      maxR = seg[k].R, best = k;",
  "    k++;",
  "  }",
  "  if (best == -1) break;  // imposible",
  "  elegidos.push_back(seg[best]);",
  "  cubierto = maxR;",
  "}",
];

function buildCover(M: number, raw: { L: number; R: number }[]) {
  const segs = [...raw].sort((a, b) => a.L - b.L || a.R - b.R);
  const steps: any[] = [{ covered: 0, chosen: [], cand: -1, scan: [], line: 1, type: "start",
    msg: `Intervalos ordenados por inicio. Hay que cubrir [0, ${M}] avanzando lo más posible cada vez.`, log: "[init] ordenados por L",
    vars: () => [["M", String(M)], ["cubierto", "0"], ["elegidos", "0"], ["best", "--"]] }];
  let covered = 0, idx = 0; const chosen: number[] = []; let posible = true, guard = 0;
  while (covered < M && guard++ < 60) {
    let maxR = covered, best = -1; const scan: number[] = []; let k = idx;
    while (k < segs.length && segs[k].L <= covered) { scan.push(k); if (segs[k].R > maxR) { maxR = segs[k].R; best = k; } k++; }
    idx = k;
    if (best === -1) { posible = false; steps.push({ covered, chosen: [...chosen], cand: -1, scan, line: 10, type: "fail",
      msg: `Imposible: ningún intervalo empieza ≤ ${covered}.`, log: `[falla] hueco en ${covered}`,
      vars: () => [["M", String(M)], ["cubierto", String(covered)], ["elegidos", String(chosen.length)], ["best", "-1"]] }); break; }
    chosen.push(best);
    steps.push({ covered, chosen: [...chosen], cand: best, scan, newCovered: maxR, line: 11, type: "pick",
      msg: `Cubierto hasta ${covered}: entre los candidatos se elige el que llega más lejos → hasta ${maxR}.`, log: `[elige] [${segs[best].L},${segs[best].R}] → ${maxR}`,
      vars: () => [["M", String(M)], ["cubierto", String(maxR)], ["elegidos", String(chosen.length)], ["best", `[${segs[best].L},${segs[best].R}]`]] });
    covered = maxR;
  }
  if (posible && covered >= M) steps.push({ covered, chosen: [...chosen], cand: -1, scan: [], line: 13, type: "done",
    msg: `Cubierto [0, ${M}] con ${chosen.length} intervalos.`, log: `[fin] ${chosen.length} intervalos`,
    vars: () => [["M", String(M)], ["cubierto", String(covered)], ["elegidos", String(chosen.length)], ["resultado", "OK"]] });
  return { steps, segs };
}

function CoverSim() {
  const [mTxt, setMTxt] = useState("8");
  const [txt, setTxt] = useState("0,3 1,4 3,7 2,5 6,8");
  const M = Math.max(1, parseInt(mTxt) || 1);
  const segsIn = useMemo(() => txt.trim().split(/\s+/).map((p) => { const [L, R] = p.split(",").map(Number); return { L, R }; }).filter((x) => !isNaN(x.L) && !isNaN(x.R)).slice(0, 12), [txt]);
  const { steps, segs } = useMemo(() => buildCover(M, segsIn), [M, segsIn]);
  const s = useStepper(steps.length, mTxt + "|" + txt);
  const cur = steps[s.i];
  const W = 380, rowH = 20, top = 36, H = top + segs.length * rowH + 14, pad = 22;
  const sx = (x: number) => pad + (x / M) * (W - 2 * pad);
  const chosenSet = new Set(cur.chosen), scanSet = new Set(cur.scan);
  const rnd = () => { const m = 6 + Math.floor(Math.random() * 5); setMTxt(String(m)); const k = 4 + Math.floor(Math.random() * 3); setTxt(Array.from({ length: k }, () => { const L = Math.floor(Math.random() * m); const R = L + 1 + Math.floor(Math.random() * (m - L)); return `${L},${R}`; }).join(" ")); };
  return (
    <SimLayout s={s} total={steps.length} msg={cur.msg} vars={cur.vars()} code={COVER_CODE} activeLine={cur.line} logs={logsUpTo(steps, s.i)}
      inputs={<><TextInput label="M" value={mTxt} onChange={setMTxt} w="w-16" /><TextInput label="intervalos L,R =" value={txt} onChange={setTxt} /><RandomBtn onClick={rnd} /></>}
      viz={
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[440px]" style={{ background: "#fff", borderRadius: 8, border: "1px solid #e2e8f0" }}>
          <line x1={sx(0)} y1={top - 14} x2={sx(M)} y2={top - 14} stroke="#cbd5e1" strokeWidth={2} />
          <motion.line animate={{ x2: sx(Math.min(cur.covered, M)) }} transition={SPRING} x1={sx(0)} y1={top - 14} x2={sx(Math.min(cur.covered, M))} y2={top - 14} stroke="#025373" strokeWidth={5} strokeLinecap="round" />
          <text x={sx(0)} y={top - 20} fontSize={10} fill="#64748b" fontFamily="monospace">0</text>
          <text x={sx(M)} y={top - 20} fontSize={10} fill="#64748b" textAnchor="end" fontFamily="monospace">{M}</text>
          {segs.map((seg, i) => {
            const y = top + i * rowH;
            const isChosen = chosenSet.has(i), isCand = cur.cand === i, isScan = scanSet.has(i);
            let stroke = "#cbd5e1", w = 4;
            if (isChosen) { stroke = "#025373"; w = 7; } else if (isCand) { stroke = "#4E84A6"; w = 7; } else if (isScan) { stroke = "#69A7BF"; w = 6; }
            return (
              <g key={i}>
                <motion.line animate={{ stroke, strokeWidth: w }} transition={{ duration: 0.25 }} x1={sx(seg.L)} y1={y} x2={sx(seg.R)} y2={y} strokeLinecap="round" />
                <text x={sx(seg.L) - 4} y={y + 3} fontSize={9} fill="#64748b" textAnchor="end" fontFamily="monospace">{seg.L}</text>
                <text x={sx(seg.R) + 4} y={y + 3} fontSize={9} fill="#64748b" fontFamily="monospace">{seg.R}</text>
              </g>
            );
          })}
        </svg>
      } />
  );
}

// ════════════════════════════════════════════════════════════════════════════════
//  Registro
// ════════════════════════════════════════════════════════════════════════════════

export function getSimulator(problem: ApiProblem): (() => JSX.Element) | null {
  const n = (problem.nombre || "").toLowerCase();
  if (n.includes("lcs") || n.includes("común") || n.includes("comun")) return LCSsim;
  if (n.includes("lis") || n.includes("creciente")) return LISsim;
  if (n.includes("mezcla") || n.includes("humo") || n.includes("color")) return MixSim;
  if (n.includes("línea") || n.includes("linea") || n.includes("recursiva") || n.includes("divide")) return LinesSim;
  if (n.includes("mayores") || n.includes("selección") || n.includes("seleccion") || n.includes("candidato")) return TopKSim;
  if (n.includes("cobertura") || n.includes("segmento") || n.includes("intervalo")) return CoverSim;
  return null;
}
