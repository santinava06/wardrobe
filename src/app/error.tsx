"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="standalone">
      <h1>No pudimos cargar Wardrobe</h1>
      <p>Volvé a intentar en unos segundos.</p>
      <button className="button button--primary" onClick={reset}>
        Reintentar
      </button>
    </main>
  );
}
