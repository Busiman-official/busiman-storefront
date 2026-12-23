export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <div className="mt-4 space-y-3 text-sm leading-6 text-slate-700">{children}</div>
    </main>
  );
}
