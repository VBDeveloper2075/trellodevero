import { useCallback, useEffect, useMemo, useState } from "react";
import { COLUMNS, type ColumnId } from "../boardConfig";
import { loadCards, saveCards } from "../storage";
import type { Assignee, CardModel } from "../types";

const ASSIGNEE_LABEL: Record<Assignee, string> = {
  "sin-asignar": "Sin asignar",
  ian: "Ian",
  vero: "Vero",
  ambos: "Ian + Vero",
};

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function cardsByColumn(cards: CardModel[]): Record<ColumnId, CardModel[]> {
  const map = Object.fromEntries(
    COLUMNS.map((c) => [c.id, [] as CardModel[]]),
  ) as Record<ColumnId, CardModel[]>;
  for (const card of cards) {
    if (map[card.columnId]) map[card.columnId].push(card);
    else map.backlog.push({ ...card, columnId: "backlog" });
  }
  return map;
}

export function KanbanBoard() {
  const [cards, setCards] = useState<CardModel[]>(() => loadCards() ?? []);
  const [draftTitle, setDraftTitle] = useState<Partial<Record<ColumnId, string>>>(
    {},
  );
  const [draggingId, setDraggingId] = useState<string | null>(null);

  useEffect(() => {
    saveCards(cards);
  }, [cards]);

  const byColumn = useMemo(() => cardsByColumn(cards), [cards]);

  const addCard = useCallback((columnId: ColumnId) => {
    const title = (draftTitle[columnId] ?? "").trim();
    if (!title) return;
    setCards((prev) => [
      ...prev,
      {
        id: newId(),
        title,
        columnId,
        assignee: "sin-asignar",
      },
    ]);
    setDraftTitle((d) => ({ ...d, [columnId]: "" }));
  }, [draftTitle]);

  const setAssignee = useCallback((id: string, assignee: Assignee) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, assignee } : c)),
    );
  }, []);

  const removeCard = useCallback((id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const moveCardToColumn = useCallback((cardId: string, columnId: ColumnId) => {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, columnId } : c)),
    );
  }, []);

  return (
    <div className="board-wrap">
      <div className="board-columns">
        {COLUMNS.map((col) => (
          <section
            key={col.id}
            className="column"
            data-column-id={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/card-id");
              if (id) moveCardToColumn(id, col.id);
              setDraggingId(null);
            }}
          >
            <header className="column-header">
              <h2>
                <span className="column-emoji" aria-hidden>
                  {col.emoji}
                </span>{" "}
                {col.title}
              </h2>
              {col.hint ? <p className="column-hint">{col.hint}</p> : null}
            </header>

            <ul className="card-list" aria-label={`Tarjetas en ${col.title}`}>
              {byColumn[col.id].map((card) => (
                <li key={card.id}>
                  <article
                    className={`card${draggingId === card.id ? " card--dragging" : ""}`}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/card-id", card.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDraggingId(card.id);
                    }}
                    onDragEnd={() => setDraggingId(null)}
                  >
                    <p className="card-title">{card.title}</p>
                    <div className="card-footer">
                      <label className="sr-only" htmlFor={`asg-${card.id}`}>
                        Responsable
                      </label>
                      <select
                        id={`asg-${card.id}`}
                        className="card-select"
                        value={card.assignee}
                        onChange={(e) =>
                          setAssignee(card.id, e.target.value as Assignee)
                        }
                      >
                        {(Object.keys(ASSIGNEE_LABEL) as Assignee[]).map((k) => (
                          <option key={k} value={k}>
                            {ASSIGNEE_LABEL[k]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-text btn-danger"
                        onClick={() => removeCard(card.id)}
                      >
                        Quitar
                      </button>
                    </div>
                  </article>
                </li>
              ))}
            </ul>

            <div className="column-add">
              <label className="sr-only" htmlFor={`new-${col.id}`}>
                Nueva tarjeta en {col.title}
              </label>
              <input
                id={`new-${col.id}`}
                type="text"
                className="input"
                placeholder="Nueva tarjeta…"
                value={draftTitle[col.id] ?? ""}
                onChange={(e) =>
                  setDraftTitle((d) => ({ ...d, [col.id]: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") addCard(col.id);
                }}
              />
              <button
                type="button"
                className="btn"
                onClick={() => addCard(col.id)}
              >
                Añadir
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
