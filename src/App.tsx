import { KanbanBoard } from "./components/KanbanBoard";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Trello de Vero e Ian</h1>
        <p className="app-sub">
          Diseño web y marketing digital — todo en el navegador; los datos se
          guardan en este dispositivo.
        </p>
      </header>
      <main>
        <KanbanBoard />
      </main>
    </div>
  );
}
