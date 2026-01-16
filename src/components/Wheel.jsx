import React, { useEffect, useMemo, useRef, useState } from "react";

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function wedgePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

// arco para texto curvo
function arcPath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

const COLORS = [
  "#0d6efd",
  "#198754",
  "#dc3545",
  "#6f42c1",
  "#fd7e14",
  "#20c997",
  "#0dcaf0",
  "#6610f2",
  "#ffc107",
  "#212529",
];

function shortenName(name, max = 18) {
  const s = (name ?? "").trim();
  if (s.length <= max) return s;
  return s.slice(0, max - 1).trim() + "…";
}

function parseRotationDeg(el) {
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return 0;

  const match = t.match(/^matrix\((.+)\)$/);
  if (!match) return 0;

  const parts = match[1].split(",").map((x) => parseFloat(x.trim()));
  if (parts.length < 6) return 0;

  const [a, b] = parts; // a=cos, b=sin
  let angle = (Math.atan2(b, a) * 180) / Math.PI;
  if (angle < 0) angle += 360;
  return angle;
}

export default function Wheel({
  items,
  selectedId,
  spinning,
  onSpinStart,
  onSpinEnd,
  size = 460,
  title,
  subtitle,
}) {
  const [rotation, setRotation] = useState(0);
  const [hoverId, setHoverId] = useState(null);

  // visor (id “en la mira” durante el giro)
  const [liveId, setLiveId] = useState(null);

  const pendingIdRef = useRef(null);
  const wheelElRef = useRef(null);
  const trackRafRef = useRef(null);

  const indexed = useMemo(() => items.map((it, idx) => ({ ...it, idx })), [items]);

  const n = Math.max(1, indexed.length);
  const slice = 360 / n;

  const cx = size / 2;
  const cy = size / 2;

  const rOuter = (size / 2) * 0.94;
  const rText = rOuter * 0.72;
  const rIndex = rOuter * 0.80;

  // texto curvo solo si hay pocas secciones
  const SHOW_TEXT_IN_SLICES = n <= 14;
  const MIN_ANGLE_FOR_TEXT = 18;

  const selectedIndex = useMemo(() => {
    if (!selectedId) return null;
    const idx = indexed.find((x) => x.id === selectedId)?.idx;
    return typeof idx === "number" ? idx : null;
  }, [indexed, selectedId]);

  const hoverIndex = useMemo(() => {
    if (!hoverId) return null;
    const idx = indexed.find((x) => x.id === hoverId)?.idx;
    return typeof idx === "number" ? idx : null;
  }, [indexed, hoverId]);

  // ---- Tracking del “bajo la flecha” mientras gira ----
  function stopTracking() {
    if (trackRafRef.current) cancelAnimationFrame(trackRafRef.current);
    trackRafRef.current = null;
  }

  function startTracking() {
    stopTracking();
    const tick = () => {
      const el = wheelElRef.current;
      if (!el) return;

      const angle = parseRotationDeg(el); // 0..360
      const base = ((360 - (angle % 360)) + 360) % 360;
      const idx = Math.floor(base / slice);
      const id = indexed[idx]?.id ?? null;

      setLiveId((prev) => (prev === id ? prev : id));
      trackRafRef.current = requestAnimationFrame(tick);
    };

    trackRafRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    if (spinning) startTracking();
    else stopTracking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, slice, indexed.length]);

  useEffect(() => () => stopTracking(), []);

  // visor: si gira -> liveId; si no gira -> selectedId; si nada -> null
  const visorGame = useMemo(() => {
    const id = spinning ? liveId : selectedId;
    if (!id) return null;
    return indexed.find((x) => x.id === id) ?? null;
  }, [indexed, liveId, selectedId, spinning]);

  const legend = !SHOW_TEXT_IN_SLICES;

  function spin() {
    if (spinning) return;
    if (!indexed.length) return;

    const pickedId = onSpinStart?.();
    if (!pickedId) return;

    pendingIdRef.current = pickedId;

    const idx = indexed.find((x) => x.id === pickedId)?.idx ?? 0;

    const centerAngle = (idx + 0.5) * slice;
    const jitter = (Math.random() - 0.5) * (slice * 0.55);
    const extraSpins = 6 + Math.floor(Math.random() * 3);

    const target = rotation + extraSpins * 360 + (360 - (centerAngle + jitter));
    setRotation(target);
  }

  const curvedFont = clamp(16 - Math.floor(n / 4), 10, 14);

  const visorColor = visorGame ? COLORS[visorGame.idx % COLORS.length] : "rgba(0,0,0,.18)";
  const visorImg = visorGame ? visorGame.thumbnailUrl || visorGame.imageUrl || "" : "";

  return (
    <div className="text-center">
      <style>{`
        .wheelWrap {
          position: relative;
          width: 100%;
          max-width: ${size}px;
          margin: 0 auto;
        }
        .wheelCard {
          border-radius: 18px;
          background: radial-gradient(900px 500px at 20% 0%, rgba(13,110,253,.10), transparent 55%),
                      radial-gradient(700px 500px at 100% 10%, rgba(111,66,193,.10), transparent 55%),
                      linear-gradient(180deg, rgba(255,255,255,.86), rgba(255,255,255,.78));
          border: 1px solid rgba(0,0,0,.06);
          padding: 14px;
        }
        .pointer {
          position: absolute;
          left: 50%;
          top: 6px;
          transform: translateX(-50%);
          width: 0;
          height: 0;
          border-left: 14px solid transparent;
          border-right: 14px solid transparent;
          border-bottom: 30px solid #111;
          filter: drop-shadow(0 6px 6px rgba(0,0,0,.28));
          z-index: 6;
        }
        .visor {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin: 8px auto 14px;
          padding: 10px 12px;
          border-radius: 14px;
          border: 1px solid rgba(0,0,0,.08);
          background: rgba(255,255,255,.82);
          box-shadow: 0 10px 26px rgba(0,0,0,.12);
        }
        .visorDot {
          width: 10px;
          height: 10px;
          border-radius: 999px;
          border: 1px solid rgba(0,0,0,.12);
          flex: 0 0 auto;
        }
        .visorThumb {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid rgba(0,0,0,.10);
          background: rgba(0,0,0,.06);
          box-shadow: 0 10px 24px rgba(0,0,0,.12);
          flex: 0 0 auto;
        }
        .visorThumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .visorThumbPlaceholder {
          width: 100%;
          height: 100%;
          background:
            radial-gradient(150px 80px at 20% 20%, rgba(13,110,253,.20), transparent 60%),
            radial-gradient(150px 80px at 80% 10%, rgba(111,66,193,.18), transparent 60%),
            linear-gradient(180deg, rgba(255,255,255,.12), rgba(255,255,255,.06));
        }
        .visorText {
          text-align: left;
          min-width: 220px;
        }
        .visorLabel {
          font-size: 12px;
          letter-spacing: .6px;
          text-transform: uppercase;
          opacity: .7;
          font-weight: 900;
          margin-bottom: 2px;
        }
        .visorName {
          font-weight: 950;
          font-size: 16px;
          line-height: 1.1;
        }
        .spinBtn {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          border-radius: 999px;
          padding: 12px 18px;
          z-index: 7;
          box-shadow: 0 12px 30px rgba(0,0,0,.18);
        }
        .legendBox {
          text-align: left;
          margin-top: 12px;
          border-radius: 14px;
          border: 1px solid rgba(0,0,0,.08);
          background: rgba(255,255,255,.78);
          padding: 10px;
          max-height: 180px;
          overflow: auto;
        }
        .legendItem {
          display: flex;
          gap: 10px;
          align-items: center;
          padding: 8px 10px;
          border-radius: 12px;
          cursor: pointer;
          transition: background .15s ease, transform .15s ease;
        }
        .legendItem:hover {
          background: rgba(13,110,253,.08);
          transform: translateY(-1px);
        }
        .legendDot {
          width: 12px;
          height: 12px;
          border-radius: 999px;
          flex: 0 0 auto;
          border: 1px solid rgba(0,0,0,.12);
        }
        .legendNum {
          font-weight: 900;
          opacity: .7;
          width: 28px;
          text-align: right;
          flex: 0 0 auto;
        }
      `}</style>

      {title && <div className="h5 mb-1">{title}</div>}
      {subtitle && <div className="text-muted small mb-2">{subtitle}</div>}

      {/* VISOR con mini portada */}
      <div className="visor">
        <div className="visorDot" style={{ background: visorColor }} />
        <div className="visorThumb">
          {visorImg ? (
            <img
              src={visorImg}
              alt="thumb"
              onError={(e) => {
                // evita icono roto blanco
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="visorThumbPlaceholder" />
          )}
        </div>

        <div className="visorText">
          <div className="visorLabel">{spinning ? "En la mira" : "Listo"}</div>
          <div className="visorName">
            {visorGame ? visorGame.name : "Gira para ver candidatos"}
          </div>
        </div>
      </div>

      <div className="wheelWrap wheelCard">
        <div className="pointer" />

        <div
          className="rounded-circle"
          style={{
            width: "100%",
            aspectRatio: "1 / 1",
            overflow: "hidden",
            position: "relative",
            background: "#fff",
            border: "1px solid rgba(0,0,0,.08)",
            boxShadow: "0 18px 50px rgba(0,0,0,.18)",
          }}
        >
          <div
            ref={wheelElRef}
            style={{
              width: "100%",
              height: "100%",
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? "transform 2.6s cubic-bezier(.12,.88,.18,1)"
                : "none",
            }}
            onTransitionEnd={() => {
              const id = pendingIdRef.current;
              pendingIdRef.current = null;
              stopTracking();
              if (id) onSpinEnd?.(id);
            }}
          >
            <svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%">
              <defs>
                <radialGradient id="wheelCenter" cx="35%" cy="30%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#111111" stopOpacity="0.92" />
                </radialGradient>
              </defs>

              {/* Aro exterior */}
              <circle
                cx={cx}
                cy={cy}
                r={rOuter}
                fill="none"
                stroke="rgba(0,0,0,.16)"
                strokeWidth="10"
              />
              <circle
                cx={cx}
                cy={cy}
                r={rOuter}
                fill="none"
                stroke="rgba(255,255,255,.85)"
                strokeWidth="3"
              />

              {indexed.map((it) => {
                const start = it.idx * slice;
                const end = (it.idx + 1) * slice;

                const path = wedgePath(cx, cy, rOuter, start, end);
                const base = COLORS[it.idx % COLORS.length];

                const isSel = selectedIndex === it.idx;
                const isHover = hoverIndex === it.idx;

                const canText = SHOW_TEXT_IN_SLICES && slice >= MIN_ANGLE_FOR_TEXT;
                const label = shortenName(it.name, 18);

                const pad = clamp(slice * 0.10, 2, 6);
                const arcId = `arc-${it.id}`;
                const arc = arcPath(cx, cy, rText, start + pad, end - pad);

                const mid = start + slice / 2;
                const pNum = polarToCartesian(cx, cy, rIndex, mid);

                return (
                  <g
                    key={it.id}
                    onMouseEnter={() => setHoverId(it.id)}
                    onMouseLeave={() => setHoverId(null)}
                  >
                    <path
                      d={path}
                      fill={base}
                      stroke={isSel ? "#000" : "rgba(255,255,255,.75)"}
                      strokeWidth={isSel ? 3 : 1}
                      opacity={isHover ? 0.98 : 0.93}
                    />
                    <path d={path} fill="rgba(255,255,255,.06)" opacity={isSel ? 0.22 : 0.12} />

                    {canText ? (
                      <>
                        <path id={arcId} d={arc} fill="none" />
                        <text
                          fill="white"
                          fontSize={curvedFont}
                          fontWeight="900"
                          style={{
                            textShadow: "0 2px 2px rgba(0,0,0,.35)",
                            userSelect: "none",
                          }}
                        >
                          <textPath
                            href={`#${arcId}`}
                            startOffset="50%"
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {label}
                          </textPath>
                        </text>
                      </>
                    ) : (
                      <text
                        x={pNum.x}
                        y={pNum.y}
                        fill="white"
                        fontSize={12}
                        fontWeight="900"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${mid} ${pNum.x} ${pNum.y})`}
                        style={{
                          textShadow: "0 2px 2px rgba(0,0,0,.35)",
                          userSelect: "none",
                        }}
                      >
                        {it.idx + 1}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Centro */}
              <circle cx={cx} cy={cy} r={rOuter * 0.19} fill="url(#wheelCenter)" />
              <circle cx={cx} cy={cy} r={rOuter * 0.075} fill="#111" />
              <circle
                cx={cx}
                cy={cy}
                r={rOuter * 0.072}
                fill="none"
                stroke="rgba(255,255,255,.55)"
                strokeWidth="2"
              />
            </svg>
          </div>

          <button
            className={`btn ${spinning ? "btn-secondary" : "btn-dark"} spinBtn`}
            onClick={spin}
            disabled={spinning || indexed.length === 0}
            title="Girar"
          >
            {spinning ? "Girando…" : "Girar"}
          </button>
        </div>

        <div className="text-muted small mt-2">
          Segmentos: <b>{indexed.length}</b>
          {legend ? <span className="ms-2">· Mira la leyenda ↓</span> : null}
        </div>

        {legend ? (
          <div className="legendBox">
            {indexed.map((it) => {
              const color = COLORS[it.idx % COLORS.length];
              const active = hoverId === it.id;
              return (
                <div
                  key={it.id}
                  className="legendItem"
                  onMouseEnter={() => setHoverId(it.id)}
                  onMouseLeave={() => setHoverId(null)}
                  style={{
                    background: active ? "rgba(13,110,253,.10)" : "transparent",
                  }}
                >
                  <div className="legendNum">{it.idx + 1}.</div>
                  <div className="legendDot" style={{ background: color }} />
                  <div style={{ fontWeight: 700 }}>{it.name}</div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
