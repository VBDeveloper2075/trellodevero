import { KanbanBoard } from "./components/KanbanBoard";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Trello de Vero e Ian</h1>
        <p className="app-sub">
          Diseño web y marketing digital — las tarjetas viven en Supabase y se
          actualizan en vivo entre equipos.
        </p>
      </header>
      <main>
        <KanbanBoard />
      </main>
    </div>
  );
}
