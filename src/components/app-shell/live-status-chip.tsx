import Link from "next/link";

type LiveStatusChipProps = {
  username?: string | null;
};

export function LiveStatusChip({ username }: LiveStatusChipProps) {
  if (!username) {
    return (
      <div
        aria-label="Publishing status: Not published"
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-3 text-sm text-ink-muted"
      >
        <span
          aria-hidden="true"
          className="size-2 rounded-full bg-ink-subtle"
        />
        Not published
      </div>
    );
  }

  return (
    <Link
      aria-label={`Open published portfolio at /${username}`}
      className="inline-flex min-h-10 items-center gap-2 rounded-full bg-live-soft px-3 font-mono text-sm text-live transition-colors hover:bg-live-soft/70"
      href={`/${username}`}
    >
      <span aria-hidden="true" className="size-2 rounded-full bg-live" />/
      {username}
    </Link>
  );
}
