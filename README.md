# Portfolios Lite

One developer portfolio builder, published at `/{username}`.

## Development

1. Use Node.js 22 and pnpm 9.
2. Copy `.env.example` to `.env.local`.
3. Add the Supabase cloud project URL and publishable key; add the service-role key for account deletion (server-side only).
4. Set `NEXT_PUBLIC_SITE_URL` for the current environment.
5. Run `pnpm install`.
6. Run `pnpm dev`.

This project uses the Supabase cloud service directly; it does not run Supabase through local Docker.

See [docs/CI_SETUP.md](docs/CI_SETUP.md) for the GitHub Actions secrets, cloud test project and
production migration approval setup.

## Supabase OAuth setup

In the Supabase dashboard, enable Google and GitHub under Authentication > Providers. Add the
development callback and production callback URLs to the provider and Supabase redirect allowlist.
