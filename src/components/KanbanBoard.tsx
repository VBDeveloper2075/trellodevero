import { useCallback, useEffect, useMemo, useState } from "react";
import { COLUMNS, COLUMN_IDS, type ColumnId } from "../boardConfig";
import { getSupabaseBrowserClient } from "../supabaseClient";
import type { Assignee, BoardCardRow, CardModel } from "../types";

const ASSIGNEE_LABEL: Record<Assignee, string> = {
  "sin-asignar": "Sin asignar",
  ian: "Ian",
  vero: "Vero",
  ambos: "Ian + Vero",
};

const TABLE = "board_cards";

function normalizeColumnId(value: string): ColumnId {
  return (COLUMN_IDS as readonly string[]).includes(value)
    ? (value as ColumnId)
    : "backlog";
}

function normalizeAssignee(value: string): Assignee {
  const allowed: Assignee[] = ["ian", "vero", "ambos", "sin-asignar"];
  return allowed.includes(value as Assignee) ? (value as Assignee) : "sin-asignar";
}

function rowToCard(row: BoardCardRow): CardModel {
  return {
    id: row.id,
    title: row.title,
    columnId: normalizeColumnId(row.column_id),
    assignee: normalizeAssignee(row.assignee),
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function sortByCreatedAt(a: CardModel, b: CardModel): number {
  return a.createdAt.localeCompare(b.createdAt);
}

function cardsByColumn(cards: CardModel[]): Record<ColumnId, CardModel[]> {
  const sorted = [...cards].sort(sortByCreatedAt);
  const map = Object.fromEntries(
    COLUMNS.map((c) => [c.id, [] as CardModel[]]),
  ) as Record<ColumnId, CardModel[]>;
  for (const card of sorted) {
    if (map[card.columnId]) map[card.columnId].push(card);
    else map.backlog.push({ ...card, columnId: "backlog" });
  }
  return map;
}

export function KanbanBoard() {
  const [cards, setCards] = useState<CardModel[]>([]);
  const [draftTitle, setDraftTitle] = useState<Partial<Record<ColumnId, string>>>(
    {},
  );
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  const supabase = getSupabaseBrowserClient();

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      setError(
        "Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en el archivo .env (copia desde .env.example).",
      );
      return;
    }

    let cancelled = false;

    async function loadInitial() {
      setError(null);
      const { data, error: qError } = await supabase
        .from(TABLE)
        .select("id,title,column_id,assignee,notes,created_at")
        .order("created_at", { ascending: true });

      if (cancelled) return;
      if (qError) {
        setError(qError.message);
        setLoading(false);
        return;
      }
      setCards((data as BoardCardRow[] | null)?.map(rowToCard) ?? []);
      setLoading(false);
    }

    void loadInitial();

    const channel = supabase
      .channel("board_cards_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: TABLE },
        (payload) => {
          setCards((prev) => {
            if (payload.eventType === "INSERT") {
              const row = payload.new as BoardCardRow;
              const card = rowToCard(row);
              if (prev.some((c) => c.id === card.id)) return prev;
              return [...prev, card];
            }
            if (payload.eventType === "UPDATE") {
              const row = payload.new as BoardCardRow;
              const card = rowToCard(row);
              return prev.map((c) => (c.id === card.id ? card : c));
            }
            if (payload.eventType === "DELETE") {
              const id = (payload.old as { id?: string })?.id;
              if (!id) return prev;
              return prev.filter((c) => c.id !== id);
            }
            return prev;
          });
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLive(true);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setLive(false);
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
      setLive(false);
    };
  }, [supabase]);

  const byColumn = useMemo(() => cardsByColumn(cards), [cards]);

  const addCard = useCallback(
    async (columnId: ColumnId) => {
      const sb = getSupabaseBrowserClient();
      const title = (draftTitle[columnId] ?? "").trim();
      if (!title || !sb) return;

      setError(null);
      const { data, error: insError } = await sb
        .from(TABLE)
        .insert({
          title,
          column_id: columnId,
          assignee: "sin-asignar",
        })
        .select("id,title,column_id,assignee,notes,created_at")
        .single();

      if (insError) {
        setError(insError.message);
        return;
      }

      const card = rowToCard(data as BoardCardRow);
      setCards((prev) =>
        prev.some((c) => c.id === card.id) ? prev : [...prev, card],
      );
      setDraftTitle((d) => ({ ...d, [columnId]: "" }));
    },
    [draftTitle],
  );

  const setAssignee = useCallback(async (id: string, assignee: Assignee) => {
    const sb = getSupabaseBrowserClient();
    if (!sb) return;

    const previous = cards;
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, assignee } : c)),
    );

    setError(null);
    const { error: upError } = await sb
      .from(TABLE)
      .update({ assignee })
      .eq("id", id);

    if (upError) {
      setCards(previous);
      setError(upError.message);
    }
  }, [cards]);

  const removeCard = useCallback(async (id: string) => {
    const sb = getSupabaseBrowserClient();
    if (!sb) return;

    const previous = cards;
    setCards((prev) => prev.filter((c) => c.id !== id));

    setError(null);
    const { error: delError } = await sb.from(TABLE).delete().eq("id", id);

    if (delError) {
      setCards(previous);
      setError(delError.message);
    }
  }, [cards]);

  const moveCardToColumn = useCallback(
    async (cardId: string, columnId: ColumnId) => {
      const sb = getSupabaseBrowserClient();
      if (!sb) return;

      const previous = cards;
      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, columnId } : c)),
      );

      setError(null);
      const { error: upError } = await sb
        .from(TABLE)
        .update({ column_id: columnId })
        .eq("id", cardId);

      if (upError) {
        setCards(previous);
        setError(upError.message);
      }
    },
    [cards],
  );

  if (!supabase && !loading) {
    return (
      <p className="board-status board-status--error" role="alert">
        {error}
      </p>
    );
  }

  return (
    <div className="board-wrap">
      {loading ? (
        <p className="board-status">Cargando tablero desde Supabase…</p>
      ) : null}
      {error ? (
        <p className="board-status board-status--error" role="alert">
          {error}
        </p>
      ) : null}
      {!loading && supabase && live ? (
        <p className="board-status board-status--live" aria-live="polite">
          Cambios en tiempo real activos: lo que haga Ian o Vero se verá aquí al
          instante.
        </p>
      ) : null}

      {!loading && supabase ? (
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
              if (id) void moveCardToColumn(id, col.id);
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
                          void setAssignee(
                            card.id,
                            e.target.value as Assignee,
                          )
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
                        onClick={() => void removeCard(card.id)}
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
                  if (e.key === "Enter") void addCard(col.id);
                }}
              />
              <button
                type="button"
                className="btn"
                onClick={() => void addCard(col.id)}
              >
                Añadir
              </button>
            </div>
          </section>
        ))}
      </div>
      ) : null}
    </div>
  );
}
