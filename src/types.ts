import type { ColumnId } from "./boardConfig";

export type Assignee = "ian" | "vero" | "ambos" | "sin-asignar";

export type CardModel = {
  id: string;
  title: string;
  columnId: ColumnId;
  assignee: Assignee;
  /** Notas breves opcionales */
  notes?: string;
  /** Orden dentro del tablero (viene de Supabase). */
  createdAt: string;
};

/** Fila tal como la devuelve Supabase (snake_case). */
export type BoardCardRow = {
  id: string;
  title: string;
  column_id: string;
  assignee: string;
  notes: string | null;
  created_at: string;
};
