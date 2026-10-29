// Página temporal de la Fase 1: la home real (hero 3D, menú) llega en las Fases 2 y 3.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-4xl font-black tracking-tight uppercase sm:text-6xl">
        Alien <span className="font-script text-neon normal-case">Cocktails</span>
      </h1>
      <p className="max-w-md text-ink-muted">
        Estamos preparando la nave. Muy pronto aterrizan los pedidos.
      </p>
    </main>
  );
}
