export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="border-b-2 border-rule-strong pb-4 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-muted">
          Independent Local Journalism · Community Edition
        </p>
        <h1 className="broadsheet-headline mt-2 text-4xl font-bold sm:text-5xl">
          The Civic Chronicle
        </h1>
      </header>
      <section className="mt-8 rounded border border-rule bg-paper-elevated p-6">
        <p className="broadsheet-body text-lg text-ink-muted">
          Editorial foundation initialized. Public newspaper feed and expandable
          articles coming in the next step.
        </p>
      </section>
    </main>
  );
}
