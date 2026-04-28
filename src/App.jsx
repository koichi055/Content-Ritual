import { useState, useEffect, useCallback } from "react";

// ── STORAGE ───────────────────────────────────────────────────────────────────
const STORAGE_KEY = "content-ritual-v1";
const DEFAULT_STATE = {
  checked: {},
  totalDays: 0,
  streak: 0,
  lastCompletedDate: null,
  goal: 30,
  history: [],
  ideas: [],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch (_) {}
  return { ...DEFAULT_STATE };
}
function saveState(s) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (_) {}
}

function isSameDay(a, b) {
  if (!a || !b) return false;
  const da = new Date(a), db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}
function isYesterday(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const y = new Date(); y.setDate(y.getDate() - 1);
  return d.getFullYear() === y.getFullYear() && d.getMonth() === y.getMonth() && d.getDate() === y.getDate();
}

// ── DATA ──────────────────────────────────────────────────────────────────────
const TASKS = [
  { id: "t1", text: "Revisá los clips del día", detail: "Abrí la galería, mirá qué grabaste hoy" },
  { id: "t2", text: "Elegí el mejor momento", detail: "Un clip o combinalos — menos de 60 seg" },
  { id: "t3", text: "Caption + sonido trending", detail: "Escribí el texto y buscá audio popular en TikTok" },
  { id: "t4", text: "Publicá", detail: "Subílo — sin perfeccionarlo demasiado" },
  { id: "t5", text: "Métricas del post anterior", detail: "Views, likes, comments — ¿qué funcionó?" },
];

const ACCENT = "#E879F9";

// ── GOAL EDITOR ───────────────────────────────────────────────────────────────
function GoalEditor({ goal, totalDays, onSave, onClose }) {
  const [val, setVal] = useState(String(goal));
  const num = parseInt(val, 10);
  const valid = !isNaN(num) && num > 0 && num <= 999;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 150, background: "rgba(8,8,8,0.97)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 32px", animation: "fadeIn 0.2s" }}>
      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 48, color: "#fff", letterSpacing: 3, marginBottom: 8 }}>META</div>
      <div style={{ color: "#555", fontSize: 12, letterSpacing: 2, textTransform: "uppercase", marginBottom: 36, textAlign: "center" }}>¿Cuántos días seguidos querés publicar?</div>
      <input type="number" value={val} onChange={e => setVal(e.target.value)} min={1} max={999}
        style={{ width: "100%", maxWidth: 200, background: "#111", border: "2px solid #333", color: "#fff", textAlign: "center", fontFamily: "'Bebas Neue', sans-serif", fontSize: 56, letterSpacing: 4, padding: "12px 0", borderRadius: 4, marginBottom: 12, outline: "none" }}
      />
      <div style={{ color: "#444", fontSize: 12, marginBottom: 36 }}>Ya completaste <span style={{ color: "#888" }}>{totalDays}</span> días</div>
      <div style={{ display: "flex", gap: 12, width: "100%", maxWidth: 320 }}>
        <button onClick={onClose} style={{ flex: 1, padding: "16px", background: "transparent", border: "2px solid #222", color: "#555", fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: 2, cursor: "pointer", borderRadius: 2 }}>CANCELAR</button>
        <button onClick={() => valid && onSave(num)} disabled={!valid} style={{ flex: 2, padding: "16px", background: valid ? "#fff" : "#111", border: "none", color: valid ? "#0a0a0a" : "#333", fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: 2, cursor: valid ? "pointer" : "not-allowed", borderRadius: 2 }}>GUARDAR META</button>
      </div>
    </div>
  );
}

// ── IDEAS PANEL ───────────────────────────────────────────────────────────────
function IdeaItem({ idea, onToggle, onDelete }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "13px 0", borderBottom: "1px solid #131313", opacity: idea.used ? 0.35 : 1 }}>
      <div onClick={() => onToggle(idea.id)} style={{ width: 20, height: 20, minWidth: 20, border: `2px solid ${idea.used ? ACCENT : "#2a2a2a"}`, borderRadius: "50%", background: idea.used ? ACCENT : "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", marginTop: 2, transition: "all 0.2s" }}>
        {idea.used && <svg width="9" height="8" viewBox="0 0 9 8" fill="none"><path d="M1 4L3.5 6.5L8 1" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: idea.used ? "#333" : "#ccc", textDecoration: idea.used ? "line-through" : "none" }}>{idea.text}</div>
        <div style={{ color: "#333", fontSize: 11, marginTop: 3 }}>{new Date(idea.date).toLocaleDateString("es-CR", { day: "numeric", month: "short" })}</div>
      </div>
      <button onClick={() => onDelete(idea.id)} style={{ background: "none", border: "none", color: "#2a2a2a", fontSize: 16, cursor: "pointer", padding: "0 4px", lineHeight: 1 }}>×</button>
    </div>
  );
}

function IdeasPanel({ ideas, onUpdate, onClose }) {
  const [text, setText] = useState("");
  const addIdea = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onUpdate([{ id: Date.now(), text: trimmed, date: new Date().toISOString(), used: false }, ...ideas]);
    setText("");
  };
  const pending = ideas.filter(i => !i.used);
  const used = ideas.filter(i => i.used);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 150, background: "#0a0a0a", display: "flex", flexDirection: "column", animation: "fadeIn 0.2s", overflow: "hidden" }}>
      <div style={{ padding: "48px 24px 16px", borderBottom: "1px solid #1a1a1a", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 36, color: "#fff", letterSpacing: 3 }}>IDEAS</div>
          <div style={{ color: "#444", fontSize: 10, letterSpacing: 3, textTransform: "uppercase", marginTop: 4 }}>{pending.length} pendientes · {used.length} usadas</div>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "1px solid #222", color: "#555", padding: "8px 16px", fontFamily: "'DM Sans', sans-serif", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", cursor: "pointer", borderRadius: 2 }}>CERRAR</button>
      </div>
      <div style={{ padding: "16px 24px", borderBottom: "1px solid #141414", flexShrink: 0 }}>
        <div style={{ display: "flex", gap: 10 }}>
          <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === "Enter" && addIdea()} placeholder="Nueva idea de contenido..."
            style={{ flex: 1, background: "#111", border: "1px solid #222", color: "#ddd", padding: "12px 14px", borderRadius: 3, fontFamily: "'DM Sans', sans-serif", fontSize: 14, outline: "none" }}
          />
          <button onClick={addIdea} style={{ background: ACCENT, border: "none", color: "#0a0a0a", padding: "12px 18px", borderRadius: 3, cursor: "pointer", fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, letterSpacing: 2, flexShrink: 0 }}>+ ADD</button>
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 24px", WebkitOverflowScrolling: "touch" }}>
        {ideas.length === 0 && <div style={{ color: "#2a2a2a", textAlign: "center", paddingTop: 48, fontFamily: "'DM Sans', sans-serif", fontSize: 14 }}>Todavía no hay ideas guardadas</div>}
        {pending.length > 0 && (<><div style={{ color: "#333", fontSize: 10, letterSpacing: 3, textTransform: "uppercase", fontFamily: "'DM Sans', sans-serif", padding: "12px 0 8px" }}>PENDIENTES</div>{pending.map(i => <IdeaItem key={i.id} idea={i} onToggle={id => onUpdate(ideas.map(x => x.id === id ? { ...x, used: !x.used } : x))} onDelete={id => onUpdate(ideas.filter(x => x.id !== id))} />)}</>)}
        {used.length > 0 && (<><div style={{ color: "#2a2a2a", fontSize: 10, letterSpacing: 3, textTransform: "uppercase", fontFamily: "'DM Sans', sans-serif", padding: "16px 0 8px" }}>USADAS</div>{used.map(i => <IdeaItem key={i.id} idea={i} onToggle={id => onUpdate(ideas.map(x => x.id === id ? { ...x, used: !x.used } : x))} onDelete={id => onUpdate(ideas.filter(x => x.id !== id))} />)}</>)}
      </div>
    </div>
  );
}

// ── CELEBRATION ───────────────────────────────────────────────────────────────
function CelebrationOverlay({ state, onContinue }) {
  const pct = Math.min(100, Math.round((state.totalDays / state.goal) * 100));
  const isStreakMilestone = state.streak > 0 && state.streak % 7 === 0;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(8,8,8,0.98)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 32px", animation: "fadeIn 0.3s" }}>
      <div style={{ fontSize: 72, marginBottom: 12, animation: "pop 0.4s ease" }}>📱</div>
      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(40px,11vw,68px)", color: ACCENT, letterSpacing: 4, textAlign: "center", lineHeight: 0.95, marginBottom: 8 }}>PUBLICADO<br />HOY ✓</div>
      <div style={{ color: "#555", fontSize: 12, letterSpacing: 3, textTransform: "uppercase", marginBottom: 32 }}>DÍA {state.totalDays} COMPLETADO</div>
      <div style={{ width: "100%", maxWidth: 320, background: "#111", borderRadius: 4, padding: "18px 22px", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <div style={{ color: "#555", fontSize: 10, letterSpacing: 3, textTransform: "uppercase", marginBottom: 4 }}>RACHA ACTUAL</div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 42, color: state.streak >= 7 ? "#F5A623" : "#fff", letterSpacing: 2, lineHeight: 1 }}>{state.streak} <span style={{ fontSize: 18, color: "#444" }}>días</span></div>
          </div>
          <div style={{ fontSize: 36 }}>{state.streak >= 30 ? "🔥🔥🔥" : state.streak >= 14 ? "🔥🔥" : state.streak >= 7 ? "🔥" : "⚡"}</div>
        </div>
        {isStreakMilestone && <div style={{ background: "#1a1000", border: "1px solid #F5A62344", borderRadius: 3, padding: "8px 12px", color: "#F5A623", fontSize: 12, fontFamily: "'DM Sans', sans-serif", textAlign: "center" }}>🎉 ¡{state.streak} días seguidos! Milestone desbloqueado</div>}
      </div>
      <div style={{ width: "100%", maxWidth: 320, background: "#111", borderRadius: 4, padding: "18px 22px", marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
          <span style={{ color: "#555", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>META</span>
          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, color: ACCENT }}>{state.totalDays}<span style={{ color: "#333", fontSize: 16 }}>/{state.goal}</span></span>
        </div>
        <div style={{ height: 5, background: "#1e1e1e", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg, ${ACCENT}88, ${ACCENT})`, borderRadius: 3 }} />
        </div>
        <div style={{ marginTop: 8, color: "#444", fontSize: 11, textAlign: "right", letterSpacing: 1 }}>{pct}% DE LA META</div>
      </div>
      <button onClick={onContinue} style={{ width: "100%", maxWidth: 320, padding: "18px", background: ACCENT, border: "none", color: "#0a0a0a", fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, letterSpacing: 4, cursor: "pointer", borderRadius: 2 }}>CONTINUAR →</button>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [state, setState] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [showGoal, setShowGoal] = useState(false);
  const [showIdeas, setShowIdeas] = useState(false);

  useEffect(() => { setState(loadState()); }, []);

  const update = useCallback((patch) => {
    setState(prev => {
      const next = { ...prev, ...patch };
      saveState(next);
      return next;
    });
  }, []);

  if (!state) return (
    <div style={{ background: "#0a0a0a", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: "#222", fontFamily: "monospace" }}>cargando...</div>
    </div>
  );

  const done = TASKS.filter(t => state.checked[t.id]).length;
  const total = TASKS.length;
  const allDone = done === total;
  const goalPct = Math.min(100, (state.totalDays / state.goal) * 100);
  const alreadyDoneToday = isSameDay(state.lastCompletedDate, new Date().toISOString());
  const streakColor = state.streak >= 14 ? "#F5A623" : state.streak >= 7 ? "#E06C75" : ACCENT;

  const handleToggle = (id) => {
    if (alreadyDoneToday) return;
    update({ checked: { ...state.checked, [id]: !state.checked[id] } });
  };

  const handleFinish = () => {
    if (!allDone || alreadyDoneToday) return;
    const now = new Date().toISOString();
    const newStreak = isYesterday(state.lastCompletedDate) ? state.streak + 1 : (!state.lastCompletedDate ? 1 : 1);
    update({ totalDays: state.totalDays + 1, streak: newStreak, lastCompletedDate: now, history: [...state.history, { date: now }], checked: {} });
    setCelebrating(true);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
        html, body { background: #0a0a0a; overscroll-behavior: none; }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes pop { 0%{transform:scale(0.4)} 80%{transform:scale(1.2)} 100%{transform:scale(1)} }
        input::placeholder { color: #333; }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; }
      `}</style>

      <div style={{ background: "#0a0a0a", minHeight: "100vh", maxWidth: 480, margin: "0 auto", paddingBottom: 48 }}>

        {/* HEADER */}
        <div style={{ padding: "48px 24px 20px", borderBottom: `3px solid ${ACCENT}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <button onClick={() => setShowGoal(true)} style={{ display: "flex", alignItems: "center", gap: 10, background: "#111", border: "1px solid #1e1e1e", borderRadius: 20, padding: "7px 14px", cursor: "pointer" }}>
              <div style={{ position: "relative", width: 28, height: 28 }}>
                <svg width="28" height="28" viewBox="0 0 28 28" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="14" cy="14" r="11" fill="none" stroke="#1e1e1e" strokeWidth="3" />
                  <circle cx="14" cy="14" r="11" fill="none" stroke={ACCENT} strokeWidth="3"
                    strokeDasharray={`${2 * Math.PI * 11}`}
                    strokeDashoffset={`${2 * Math.PI * 11 * (1 - goalPct / 100)}`}
                    strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.6s" }}
                  />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Bebas Neue', sans-serif", fontSize: 8, color: ACCENT }}>{Math.round(goalPct)}</div>
              </div>
              <div>
                <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 16, color: "#fff", letterSpacing: 2, lineHeight: 1 }}>{state.totalDays}<span style={{ color: "#333", fontSize: 13 }}>/{state.goal}</span></div>
                <div style={{ color: "#444", fontSize: 9, letterSpacing: 2, textTransform: "uppercase" }}>días</div>
              </div>
            </button>
            <button onClick={() => setShowIdeas(true)} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "1px solid #1e1e1e", color: "#555", padding: "8px 14px", fontFamily: "'DM Sans', sans-serif", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", cursor: "pointer", borderRadius: 2 }}>
              💡 IDEAS
              {state.ideas.filter(i => !i.used).length > 0 && (
                <span style={{ background: ACCENT, color: "#0a0a0a", borderRadius: "50%", width: 16, height: 16, fontSize: 9, fontFamily: "'Bebas Neue', sans-serif", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {state.ideas.filter(i => !i.used).length}
                </span>
              )}
            </button>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ color: "#333", fontSize: 10, letterSpacing: 4, textTransform: "uppercase", marginBottom: 6, fontFamily: "'DM Sans', sans-serif" }}>CONTENT RITUAL</div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: "clamp(50px,14vw,76px)", color: ACCENT, lineHeight: 0.88, letterSpacing: 2 }}>PUBLICA<br />HOY</div>
            </div>
            <div style={{ fontSize: 48, lineHeight: 1, marginTop: 8 }}>📱</div>
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 16, background: "#0e0e0e", border: `1px solid ${streakColor}33`, borderRadius: 20, padding: "7px 14px" }}>
            <span style={{ fontSize: 16 }}>{state.streak >= 14 ? "🔥" : state.streak >= 7 ? "⚡" : "✦"}</span>
            <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: streakColor, letterSpacing: 2 }}>{state.streak}</span>
            <span style={{ color: "#444", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", fontFamily: "'DM Sans', sans-serif" }}>{state.streak === 1 ? "día seguido" : "días seguidos"}</span>
          </div>
        </div>

        {alreadyDoneToday && (
          <div style={{ margin: "16px 24px 0", padding: "12px 16px", background: "#0d1a0d", border: "1px solid #7ED4AD33", borderRadius: 3, color: "#7ED4AD", fontSize: 13, fontFamily: "'DM Sans', sans-serif", textAlign: "center", letterSpacing: 1 }}>
            ✓ Ya publicaste hoy — volvé mañana
          </div>
        )}

        {!alreadyDoneToday && (
          <div style={{ padding: "18px 24px 0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "#333", fontSize: 10, letterSpacing: 3, textTransform: "uppercase", fontFamily: "'DM Sans', sans-serif" }}>PROGRESO DE HOY</span>
              <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: done > 0 ? ACCENT : "#262626" }}>{done}/{total}</span>
            </div>
            <div style={{ height: 5, background: "#141414", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(done / total) * 100}%`, background: ACCENT, borderRadius: 3, transition: "width 0.4s cubic-bezier(0.4,0,0.2,1)" }} />
            </div>
          </div>
        )}

        <div style={{ padding: "4px 24px 0" }}>
          {TASKS.map(task => {
            const isChecked = !!state.checked[task.id];
            return (
              <div key={task.id} onClick={() => handleToggle(task.id)} style={{ display: "flex", alignItems: "flex-start", gap: 16, padding: "17px 0", borderBottom: "1px solid #131313", cursor: alreadyDoneToday ? "default" : "pointer", opacity: isChecked || alreadyDoneToday ? 0.35 : 1, transition: "opacity 0.2s" }}>
                <div style={{ width: 22, height: 22, minWidth: 22, border: `2px solid ${isChecked ? ACCENT : "#222"}`, borderRadius: 3, background: isChecked ? ACCENT : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", marginTop: 2 }}>
                  {isChecked && <svg width="11" height="9" viewBox="0 0 11 9" fill="none"><path d="M1 4.5L4 7.5L10 1" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </div>
                <div>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15, fontWeight: 500, color: isChecked ? "#2e2e2e" : "#ddd", textDecoration: isChecked ? "line-through" : "none", transition: "all 0.2s", marginBottom: 3 }}>{task.text}</div>
                  <div style={{ color: "#3e3e3e", fontSize: 12 }}>{task.detail}</div>
                </div>
              </div>
            );
          })}
        </div>

        {!alreadyDoneToday && (
          <div style={{ padding: "28px 24px 0" }}>
            <button onClick={handleFinish} disabled={!allDone} style={{ width: "100%", padding: "19px", background: allDone ? ACCENT : "#0e0e0e", border: `2px solid ${allDone ? ACCENT : "#1a1a1a"}`, color: allDone ? "#0a0a0a" : "#262626", fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, letterSpacing: 4, cursor: allDone ? "pointer" : "not-allowed", borderRadius: 2, transition: "all 0.3s" }}>
              {allDone ? "MARCAR DÍA COMO PUBLICADO 📱" : `FALTAN ${total - done} PASO${total - done !== 1 ? "S" : ""}`}
            </button>
          </div>
        )}

        <div style={{ textAlign: "center", padding: "16px 24px 0", display: "flex", justifyContent: "center", gap: 6, alignItems: "center" }}>
          <button onClick={() => { if (!confirm("¿Resetear el día actual?")) return; update({ checked: {} }); }} style={{ background: "none", border: "none", color: "#262626", fontSize: 11, letterSpacing: 1, textTransform: "uppercase", cursor: "pointer", textDecoration: "underline", fontFamily: "'DM Sans', sans-serif" }}>Resetear día</button>
          <span style={{ color: "#1a1a1a" }}>·</span>
          <button onClick={() => { if (!confirm(`¿Borrar TODO?\n${state.totalDays} días · racha de ${state.streak}`)) return; if (!confirm("¿Seguro?")) return; const fresh = { ...DEFAULT_STATE, goal: state.goal, ideas: state.ideas }; saveState(fresh); setState(fresh); }} style={{ background: "none", border: "none", color: "#262626", fontSize: 11, letterSpacing: 1, textTransform: "uppercase", cursor: "pointer", textDecoration: "underline", fontFamily: "'DM Sans', sans-serif" }}>Reiniciar todo</button>
        </div>
      </div>

      {celebrating && <CelebrationOverlay state={state} onContinue={() => setCelebrating(false)} />}
      {showGoal && <GoalEditor goal={state.goal} totalDays={state.totalDays} onSave={n => { update({ goal: n }); setShowGoal(false); }} onClose={() => setShowGoal(false)} />}
      {showIdeas && <IdeasPanel ideas={state.ideas} onUpdate={ideas => update({ ideas })} onClose={() => setShowIdeas(false)} />}
    </>
  );
}
