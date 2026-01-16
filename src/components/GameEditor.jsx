import React, { useState } from "react";
import { clamp } from "../lib/utils";

export default function GameEditor({ initial, onClose, onSave }) {
  const [g, setG] = useState(() => ({ ...initial }));
  const [tagText, setTagText] = useState("");

  if (!g) return null;

  function addTag() {
    const t = tagText.trim();
    if (!t) return;
    const next = Array.from(new Set([...(g.tags ?? []), t]));
    setG((x) => ({ ...x, tags: next }));
    setTagText("");
  }

  function removeTag(t) {
    setG((x) => ({ ...x, tags: (x.tags ?? []).filter((z) => z !== t) }));
  }

  function validateAndSave() {
    const name = (g.name ?? "").trim();
    if (!name) return alert("Pon un nombre.");
    if (!g.id) return alert("ID inválido.");
    if (g.playersMin > g.playersMax)
      return alert("playersMin no puede ser mayor que playersMax.");
    if (g.minutesMin > g.minutesMax)
      return alert("minutesMin no puede ser mayor que minutesMax.");

    onSave({
      ...g,
      name,
      rating: clamp(Number(g.rating || 3), 1, 5),
      weightBase: Math.max(0.05, Number(g.weightBase || 1)),
      imageUrl: (g.imageUrl ?? "").trim(),
      thumbnailUrl: (g.thumbnailUrl ?? "").trim(),
    });
  }

  return (
    <div
      className="modal fade show"
      style={{ display: "block", background: "rgba(0,0,0,.5)" }}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <div>
              <h5 className="modal-title">
                {initial?.name ? "Editar" : "Añadir"} juego
              </h5>
              <div className="text-muted small">
                Expansiones cuentan como juegos separados.
              </div>
            </div>
            <button className="btn btn-outline-secondary" onClick={onClose}>
              Cerrar
            </button>
          </div>

          <div className="modal-body">
            <div className="row g-3">
              <Field label="Nombre" className="col-md-6">
                <input
                  className="form-control"
                  value={g.name ?? ""}
                  onChange={(e) => setG((x) => ({ ...x, name: e.target.value }))}
                  placeholder="Ej: The White Castle"
                />
              </Field>

              <Field label="Categoría" className="col-md-6">
                <select
                  className="form-select"
                  value={g.mode}
                  onChange={(e) =>
                    setG((x) => ({ ...x, mode: e.target.value }))
                  }
                >
                  <option value="rapida">Party</option>
                  <option value="estrategica">Estrategia</option>
                </select>
              </Field>

              <Field label="Jugadores (min)" className="col-md-3">
                <input
                  type="number"
                  min={1}
                  max={12}
                  className="form-control"
                  value={g.playersMin ?? 1}
                  onChange={(e) =>
                    setG((x) => ({
                      ...x,
                      playersMin: Number(e.target.value || 1),
                    }))
                  }
                />
              </Field>

              <Field label="Jugadores (max)" className="col-md-3">
                <input
                  type="number"
                  min={1}
                  max={12}
                  className="form-control"
                  value={g.playersMax ?? 4}
                  onChange={(e) =>
                    setG((x) => ({
                      ...x,
                      playersMax: Number(e.target.value || 4),
                    }))
                  }
                />
              </Field>

              <Field label="Minutos (min)" className="col-md-3">
                <input
                  type="number"
                  min={5}
                  max={300}
                  className="form-control"
                  value={g.minutesMin ?? 30}
                  onChange={(e) =>
                    setG((x) => ({
                      ...x,
                      minutesMin: Number(e.target.value || 30),
                    }))
                  }
                />
              </Field>

              <Field label="Minutos (max)" className="col-md-3">
                <input
                  type="number"
                  min={5}
                  max={300}
                  className="form-control"
                  value={g.minutesMax ?? 60}
                  onChange={(e) =>
                    setG((x) => ({
                      ...x,
                      minutesMax: Number(e.target.value || 60),
                    }))
                  }
                />
              </Field>

              <Field label="⭐ Rating (1-5)" className="col-md-3">
                <input
                  type="number"
                  min={1}
                  max={5}
                  className="form-control"
                  value={g.rating ?? 3}
                  onChange={(e) =>
                    setG((x) => ({ ...x, rating: Number(e.target.value || 3) }))
                  }
                />
              </Field>

              <Field
                label="Peso base (0.5 - 1.5 típico)"
                className="col-md-5"
              >
                <input
                  type="number"
                  step="0.05"
                  min={0.05}
                  max={5}
                  className="form-control"
                  value={g.weightBase ?? 1}
                  onChange={(e) =>
                    setG((x) => ({
                      ...x,
                      weightBase: Number(e.target.value || 1),
                    }))
                  }
                />
              </Field>

              <Field label="ID (auto)" className="col-md-4">
                <input className="form-control" value={g.id ?? ""} readOnly />
              </Field>

              {/* ✅ NUEVO: URLs de imagen */}
              <Field label="Imagen (URL)" className="col-12">
                <input
                  className="form-control"
                  value={g.imageUrl ?? ""}
                  onChange={(e) =>
                    setG((x) => ({ ...x, imageUrl: e.target.value }))
                  }
                  placeholder="https://... (portada)"
                />
                <div className="text-muted small mt-1">
                  Pega una URL directa a una imagen (jpg/png/webp). Si está vacía,
                  se muestra un placeholder.
                </div>
              </Field>

              <Field label="Miniatura (URL, opcional)" className="col-12">
                <input
                  className="form-control"
                  value={g.thumbnailUrl ?? ""}
                  onChange={(e) =>
                    setG((x) => ({ ...x, thumbnailUrl: e.target.value }))
                  }
                  placeholder="https://... (thumbnail)"
                />
              </Field>

              <div className="col-12">
                <div className="small text-muted">Tags</div>
                <div className="d-flex gap-2 mt-2">
                  <input
                    className="form-control"
                    value={tagText}
                    onChange={(e) => setTagText(e.target.value)}
                    placeholder="Ej: party, euro, expansion"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                  />
                  <button className="btn btn-outline-primary" onClick={addTag}>
                    Añadir
                  </button>
                </div>

                <div className="d-flex flex-wrap gap-2 mt-3">
                  {(g.tags ?? []).map((t) => (
                    <button
                      key={t}
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => removeTag(t)}
                      title="Quitar"
                    >
                      #{t} ✕
                    </button>
                  ))}
                  {(g.tags ?? []).length === 0 && (
                    <div className="text-muted">Sin tags</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button className="btn btn-outline-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn btn-dark" onClick={validateAndSave}>
              Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, className, children }) {
  return (
    <label className={className ?? "col-12"}>
      <div className="small text-muted">{label}</div>
      <div className="mt-1">{children}</div>
    </label>
  );
}
