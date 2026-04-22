/**
 * Definición de columnas del flujo Ian + Vero.
 * Para cambiar nombres u orden, edita solo este archivo.
 */
export type ColumnId =
  | "backlog"
  | "diseno"
  | "marketing"
  | "progreso"
  | "revision"
  | "terminado";

export type ColumnDefinition = {
  id: ColumnId;
  /** Emoji corto para el encabezado de la columna */
  emoji: string;
  /** Título visible */
  title: string;
  /** Ayuda breve debajo del título (opcional) */
  hint?: string;
};

export const COLUMNS: ColumnDefinition[] = [
  {
    id: "backlog",
    emoji: "💡",
    title: "Backlog / Ideas",
    hint: "Propuestas sueltas.",
  },
  {
    id: "diseno",
    emoji: "🎨",
    title: "Tareas de Diseño Web",
    hint: "Wireframes, UI/UX, imágenes…",
  },
  {
    id: "marketing",
    emoji: "📈",
    title: "Tareas de Marketing",
    hint: "Copy, SEO, analíticas…",
  },
  {
    id: "progreso",
    emoji: "🚀",
    title: "En Progreso",
    hint: "Lo que trabajamos hoy.",
  },
  {
    id: "revision",
    emoji: "👀",
    title: "Revisión",
    hint: "Validar el trabajo del otro.",
  },
  {
    id: "terminado",
    emoji: "✅",
    title: "Terminado",
    hint: "Listo y publicado.",
  },
];

export const COLUMN_IDS = COLUMNS.map((c) => c.id) as ColumnId[];
