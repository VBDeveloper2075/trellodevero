import type { ColumnId } from "./boardConfig";

export type Assignee = "ian" | "vero" | "ambos" | "sin-asignar";

export type CardModel = {
  id: string;
  title: string;
  columnId: ColumnId;
  assignee: Assignee;
  /** Notas breves opcionales */
  notes?: string;
};
