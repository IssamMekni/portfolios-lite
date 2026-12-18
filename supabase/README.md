# Supabase

This directory contains the project CLI configuration and versioned migrations. The application
uses the Supabase cloud project directly; do not start a local Supabase stack or run `db reset`.

Database commands explicitly target the configured cloud project. Review migration output before
applying changes, and use a separate non-production cloud project for integration and RLS tests.
Keep local CLI state and credentials out of version control.
