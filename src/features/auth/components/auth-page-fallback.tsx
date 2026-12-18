export function AuthPageFallback() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading sign-in page"
      className="w-full max-w-[400px] rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted sm:p-8"
      role="status"
    >
      Loading sign-in page…
    </section>
  );
}
