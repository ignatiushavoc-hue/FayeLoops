import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  return (
    <main>
      <p className="studio">Independent Crochet Studio</p>
      <h1>Faye Loops</h1>
      <p className="tagline">Making beautiful things, one loop at a time.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
);
