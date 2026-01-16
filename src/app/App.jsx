import React, { useEffect, useMemo, useRef, useState } from "react";
import GameEditor from "../components/GameEditor.jsx";
import Wheel from "../components/Wheel.jsx";
import ConfettiBurst from "../components/ConfettiBurst.jsx";
import { DEFAULT_GAMES } from "../data/defaultGames.js";
import { uid, clamp, formatDate } from "../lib/utils.js";
import { loadState, saveState } from "../lib/storage.js";
import { weightedPick, buildCandidates } from "../lib/roulette.js";

const PLACEHOLDER = "/covers/placeholder.png";

export default function App() {
  return <BoardGameRouletteApp />;
}

function BoardGameRouletteApp() {
  const AVOID_LAST_N = 3;

  const WEIGHTS = {
    weightByRating: true,
    weightByRecency: true,
    weightByUnderplayed: true,
  };

  const [state, setState] = useState(() => {
    const loaded = loadState();
    return loaded ?? { games: DEFAULT_GAMES, history: [] };
  });

  useEffect(() => saveState(state), [state]);

  const { games, history } = state;

  const [spinning, setSpinning] = useState(false);
  const [activeWheel, setActiveWheel] = useState("party");

  const [pendingResultId, setPendingResultId] = useState(null);
  const [resultId, setResultId] = useState(null);

  const [confettiKey, setConfettiKey] = useState(0);
  const [revealKey, setRevealKey] = useState(0);

  const spinLockRef = useRef(false);

  const gameStats = useMemo(() => {
    const counts = new Map();
    const lastPlayed = new Map();
    for (const h of history) {
      counts.set(h.id, (counts.get(h.id) ?? 0) + 1);
      if (!lastPlayed.has(h.id)) lastPlayed.set(h.id, h.playedAt);
    }
    return { counts, lastPlayed };
  }, [history]);

  const lastNIds = useMemo(() => {
    return history.slice(0, clamp(AVOID_LAST_N, 0, 50)).map((h) => h.id);
  }, [history]);

  const partyGames = useMemo(() => games.filter((g) => g.mode === "rapida"), [games]);
  const strategyGames = useMemo(
    () => games.filter((g) => g.mode === "estrategica"),
    [games]
  );

  const partyCandidates = useMemo(() => {
    return buildCandidates({
      gamesInCategory: partyGames,
      lastNIds,
      gameStats,
      nowMs: Date.now(),
      settings: WEIGHTS,
    });
  }, [partyGames, lastNIds, gameStats]);

  const strategyCandidates = useMemo(() => {
    return buildCandidates({
      gamesInCategory: strategyGames,
      lastNIds,
      gameStats,
      nowMs: Date.now(),
      settings: WEIGHTS,
    });
  }, [strategyGames, lastNIds, gameStats]);

  const currentResult = useMemo(() => {
    if (!resultId) return null;
    return games.find((g) => g.id === resultId) ?? null;
  }, [games, resultId]);

  const coverOf = (g) => (g ? g.thumbnailUrl || g.imageUrl || PLACEHOLDER : PLACEHOLDER);

  function pickFrom(candidates) {
    const picked = weightedPick(candidates);
    return picked?.id ?? null;
  }

  function onSpinStart(which) {
    if (spinLockRef.current) return null;
    const candidates = which === "party" ? partyCandidates : strategyCandidates;
    if (!candidates.length) return null;

    spinLockRef.current = true;
    setSpinning(true);
    setActiveWheel(which);

    const id = pickFrom(candidates);
    if (!id) {
      setSpinning(false);
      spinLockRef.current = false;
      return null;
    }

    setPendingResultId(id);
    return id;
  }

  function onSpinEnd(id) {
    setSpinning(false);
    spinLockRef.current = false;

    setResultId(id);
    setPendingResultId(null);

    setConfettiKey((k) => k + 1);
    setRevealKey((k) => k + 1);
  }

  function markPlayed() {
    if (!currentResult) return;
    const entry = {
      id: currentResult.id,
      name: currentResult.name,
      category: currentResult.mode === "rapida" ? "party" : "estrategia",
      playedAt: Date.now(),
    };
    setState((s) => ({ ...s, history: [entry, ...s.history].slice(0, 500) }));
  }

  // Editor / library
  const [editing, setEditing] = useState(null);
  const editGame = editing && editing !== "new" ? games.find((g) => g.id === editing) : null;

  function openNew() {
    setEditing("new");
  }
  function openEdit(id) {
    setEditing(id);
  }
  function saveGame(g) {
    setState((s) => {
      const exists = s.games.some((x) => x.id === g.id);
      const next = exists ? s.games.map((x) => (x.id === g.id ? g : x)) : [g, ...s.games];
      return { ...s, games: next };
    });
    setEditing(null);
  }
  function deleteGame(id) {
    if (!confirm("¿Eliminar este juego?")) return;
    setState((s) => ({
      ...s,
      games: s.games.filter((g) => g.id !== id),
      history: s.history.filter((h) => h.id !== id),
    }));
    if (resultId === id) setResultId(null);
    if (pendingResultId === id) setPendingResultId(null);
  }

  function resetAll() {
    if (!confirm("¿Seguro? Se borrarán juegos e historial.")) return;
    setState({ games: DEFAULT_GAMES, history: [] });
    setResultId(null);
    setPendingResultId(null);
  }

  const isRevealed = !!currentResult;
  const displayName =
    spinning && pendingResultId ? "Girando…" : currentResult ? currentResult.name : "";
  const displayImg = spinning && pendingResultId ? PLACEHOLDER : coverOf(currentResult);

  return (
    <div className="py-4">
      <div className="container">
        <style>{`
          @keyframes neonPop {
            0% { transform: scale(.96); filter: brightness(.95); }
            55% { transform: scale(1.03); filter: brightness(1.08); }
            100% { transform: scale(1); filter: brightness(1); }
          }
          @keyframes neonPulse {
            0%, 100% { box-shadow:
              0 18px 60px rgba(13,110,253,.20),
              0 0 0 1px rgba(255,255,255,.06),
              0 0 22px rgba(13,110,253,.25),
              0 0 50px rgba(111,66,193,.18);
            }
            50% { box-shadow:
              0 22px 76px rgba(13,110,253,.26),
              0 0 0 1px rgba(255,255,255,.08),
              0 0 30px rgba(13,110,253,.32),
              0 0 70px rgba(111,66,193,.24);
            }
          }
          @keyframes scanShimmer {
            0% { transform: translateX(-120%) rotate(18deg); opacity: 0; }
            20% { opacity: .35; }
            70% { opacity: .18; }
            100% { transform: translateX(220%) rotate(18deg); opacity: 0; }
          }

          .neonCard {
            position: relative;
            overflow: hidden;
            border-radius: 22px; /* más redondeado */
            background:
              radial-gradient(900px 420px at 10% -10%, rgba(13,110,253,.30), transparent 55%),
              radial-gradient(700px 380px at 110% 10%, rgba(111,66,193,.26), transparent 55%),
              linear-gradient(180deg, rgba(10,12,18,.98), rgba(8,10,14,.98));
            border: 1px solid rgba(255,255,255,.08);
          }
          .neonBorder {
            position: absolute;
            inset: 0;
            pointer-events: none;
            border-radius: 22px;
            box-shadow:
              inset 0 0 0 1px rgba(255,255,255,.06),
              inset 0 0 0 2px rgba(13,110,253,.16);
          }
          .neonShimmer {
            position: absolute;
            inset: -45% -45%;
            background: linear-gradient(90deg, transparent 40%, rgba(255,255,255,.32) 50%, transparent 60%);
            transform: translateX(-120%) rotate(18deg);
            animation: scanShimmer 950ms ease-out 1;
            pointer-events: none;
          }

          .winnerPill {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            padding: 10px 14px; /* más aire */
            border-radius: 999px;
            background: rgba(255,255,255,.06);
            border: 1px solid rgba(255,255,255,.10);
            color: rgba(255,255,255,.92);
            font-weight: 800;
            letter-spacing: .6px;
            text-transform: uppercase;
            backdrop-filter: blur(6px);
          }
          .winnerTitle {
            color: #fff;
            font-weight: 950;
            line-height: 1.05;
            letter-spacing: -.4px;
            font-size: clamp(1.6rem, 2.6vw + 1rem, 2.75rem);
            text-shadow: 0 10px 30px rgba(0,0,0,.45);
            margin-top: 6px;
          }
          .winnerSub {
            color: rgba(255,255,255,.72);
            font-weight: 650;
          }

          .coverFrame {
            width: 200px; /* un poco más grande */
            height: 200px;
            border-radius: 20px;
            overflow: hidden;
            background: rgba(255,255,255,.04);
            border: 1px solid rgba(255,255,255,.10);
            box-shadow:
              0 24px 70px rgba(0,0,0,.45),
              0 0 0 1px rgba(13,110,253,.14),
              0 0 26px rgba(13,110,253,.18);
          }
          .coverFrame img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .neonBtnPrimary {
            border-radius: 16px !important;
            padding-top: 12px !important;
            padding-bottom: 12px !important;
            box-shadow: 0 18px 45px rgba(13,110,253,.20);
          }
          .neonBtnGhost {
            border-radius: 16px !important;
            padding-top: 12px !important;
            padding-bottom: 12px !important;
            border-color: rgba(255,255,255,.22) !important;
            color: rgba(255,255,255,.92) !important;
            background: rgba(255,255,255,.03) !important;
          }
          .neonMuted {
            color: rgba(255,255,255,.65);
          }
        `}</style>

        <header className="d-flex flex-column flex-lg-row justify-content-lg-between align-items-lg-end gap-2">
          <div>
            <h1 className="h3 mb-1">Ruleta de Juegos</h1>
            <div className="text-muted small">🎉 Party vs 🧠 Estrategia</div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-outline-primary" onClick={openNew}>
              + Añadir juego
            </button>
            <button
              className="btn btn-outline-secondary"
              onClick={() => setState((s) => ({ ...s, history: [] }))}
            >
              Borrar historial
            </button>
            <button className="btn btn-outline-danger" onClick={resetAll}>
              Reset
            </button>
          </div>
        </header>

        <div className="row g-4 mt-2">
          {/* RULETA */}
          <div className="col-lg-7">
            <div className="card shadow-sm">
              <div className="card-body">
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <button
                    className={`btn ${
                      activeWheel === "party" ? "btn-success" : "btn-outline-success"
                    }`}
                    onClick={() => setActiveWheel("party")}
                    disabled={spinning}
                  >
                    Party
                  </button>
                  <button
                    className={`btn ${
                      activeWheel === "estrategia" ? "btn-dark" : "btn-outline-dark"
                    }`}
                    onClick={() => setActiveWheel("estrategia")}
                    disabled={spinning}
                  >
                    Estrategia
                  </button>
                  <div className="ms-auto text-muted small d-flex align-items-center">
                    Evita últimos {AVOID_LAST_N}
                  </div>
                </div>

                {activeWheel === "party" ? (
                  <Wheel
                    title="🎉 Ruleta Party"
                    subtitle="Rápidos, ligeros, para grupo"
                    items={partyCandidates}
                    selectedId={resultId}
                    spinning={spinning}
                    onSpinStart={() => onSpinStart("party")}
                    onSpinEnd={onSpinEnd}
                  />
                ) : (
                  <Wheel
                    title="🧠 Ruleta Estratégica"
                    subtitle="Más largo, euro, decisiones"
                    items={strategyCandidates}
                    selectedId={resultId}
                    spinning={spinning}
                    onSpinStart={() => onSpinStart("estrategia")}
                    onSpinEnd={onSpinEnd}
                  />
                )}
              </div>
            </div>
          </div>

          {/* RESULTADO (MÁS AIRE) */}
          <div className="col-lg-5">
            <div
              className="neonCard"
              style={{
                minHeight: 320, // más alto
                padding: 10,    // margen interno extra (aire al borde)
                animation: isRevealed ? "neonPop 560ms ease-out" : undefined,
              }}
              key={revealKey}
            >
              {/* pulso (sombra externa) */}
              <div
                style={{
                  position: "absolute",
                  inset: 10, // para que el pulso no se coma el borde
                  borderRadius: 18,
                  animation: isRevealed ? "neonPulse 2.6s ease-in-out infinite" : "none",
                  pointerEvents: "none",
                }}
              />

              <div style={{ position: "absolute", inset: 10, borderRadius: 18, overflow: "hidden" }}>
                <ConfettiBurst fireKey={confettiKey} />
                {isRevealed && <div className="neonShimmer" />}
              </div>

              <div
                className="neonBorder"
                style={{ inset: 10, borderRadius: 18 }}
              />

              {/* Contenido con padding grande */}
              <div
                className="card-body"
                style={{
                  position: "relative",
                  padding: "24px", // ✅ más padding (lo que pedías)
                }}
              >
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <span className="winnerPill">🏆 {spinning ? "WINNER" : isRevealed ? "WINNER" : "READY"}</span>

                  <span
                    className="badge"
                    style={{
                      padding: "10px 14px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,.06)",
                      border: "1px solid rgba(255,255,255,.10)",
                      color: "rgba(255,255,255,.88)",
                    }}
                  >
                    {activeWheel === "party" ? "Party" : "Estrategia"}
                  </span>
                </div>

                <div className="winnerSub">{spinning ? "Girando…" : "Seleccionado"}</div>
                {displayName ? <div className="winnerTitle">{displayName}</div> : null}

                {/* Más separación */}
                <div className="mt-4 d-flex gap-4 align-items-center flex-wrap">
                <div className="coverFrame">
  {(spinning || currentResult) ? (
    <img
      src={spinning && pendingResultId ? PLACEHOLDER : displayImg}
      onError={(e) => {
        // si no existe placeholder, NO queremos que aparezca el icono “roto”
        e.currentTarget.style.display = "none";
      }}
      alt="cover"
    />
  ) : (
    // ✅ placeholder visual sin <img> (evita el cuadrito blanco)
    <div
      style={{
        width: "100%",
        height: "100%",
        background:
          "radial-gradient(400px 200px at 20% 10%, rgba(13,110,253,.18), transparent 55%)," +
          "radial-gradient(300px 200px at 90% 10%, rgba(111,66,193,.16), transparent 55%)," +
          "linear-gradient(180deg, rgba(255,255,255,.06), rgba(255,255,255,.03))",
        borderRadius: "18px",
      }}
    />
  )}
</div>


                  <div className="flex-grow-1" style={{ minWidth: 240 }}>
                    <div className="d-grid gap-3">
                      <button
                        className="btn btn-primary btn-lg neonBtnPrimary"
                        onClick={markPlayed}
                        disabled={!currentResult}
                      >
                        ✅ Marcar como jugado
                      </button>

                      <button
                        className="btn btn-outline-light neonBtnGhost"
                        onClick={() => currentResult && openEdit(currentResult.id)}
                        disabled={!currentResult}
                      >
                        Editar este juego
                      </button>
                    </div>

                    {!currentResult && !spinning && (
                      <div className="neonMuted small mt-3">
                        Gira la ruleta para elegir un juego.
                      </div>
                    )}
                  </div>
                </div>

                {/* espacio inferior */}
                <div style={{ height: 6 }} />
              </div>
            </div>

            {/* HISTORIAL */}
            <div className="card shadow-sm mt-4">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center">
                  <div className="h6 mb-0">Historial</div>
                  <div className="text-muted small">{history.length} registros</div>
                </div>

                {history.length === 0 ? (
                  <div className="text-muted small mt-2">Aún no hay partidas.</div>
                ) : (
                  <div className="mt-3 d-flex flex-column gap-2">
                    {history.slice(0, 8).map((h, idx) => (
                      <div key={idx} className="border rounded p-2 bg-white">
                        <div className="fw-semibold">{h.name}</div>
                        <div className="text-muted small">
                          {(h.category === "party" ? "Party" : "Estrategia")} ·{" "}
                          {formatDate(h.playedAt)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* BIBLIOTECA */}
        <div className="card shadow-sm mt-4">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <div className="h5 mb-0">Biblioteca</div>
                <div className="text-muted small">
                  Total: <b>{games.length}</b>
                </div>
              </div>
              <button className="btn btn-outline-primary" onClick={openNew}>
                + Añadir
              </button>
            </div>

            <div className="row g-3 mt-2">
              {games
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((g) => (
                  <div key={g.id} className="col-md-6 col-xl-4">
                    <div className="border rounded p-3 bg-white h-100">
                      <div className="d-flex gap-3">
                        <img
                          src={coverOf(g)}
                          onError={(e) => (e.currentTarget.src = PLACEHOLDER)}
                          width={64}
                          height={64}
                          className="rounded border bg-white"
                          style={{ objectFit: "cover" }}
                          alt={g.name}
                        />
                        <div className="flex-grow-1">
                          <div className="fw-semibold">{g.name}</div>
                          <div className="text-muted small">
                            {g.mode === "rapida" ? "Party" : "Estrategia"}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex gap-2 mt-3">
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => openEdit(g.id)}
                        >
                          Editar
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => deleteGame(g.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {editing && (
              <GameEditor
                key={editing}
                initial={
                  editing === "new"
                    ? {
                        id: uid(),
                        name: "",
                        mode: "rapida",
                        playersMin: 2,
                        playersMax: 6,
                        minutesMin: 15,
                        minutesMax: 45,
                        weightBase: 1,
                        rating: 4,
                        tags: [],
                        imageUrl: "",
                        thumbnailUrl: "",
                      }
                    : editGame
                }
                onClose={() => setEditing(null)}
                onSave={saveGame}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
