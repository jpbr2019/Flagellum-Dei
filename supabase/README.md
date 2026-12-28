# Supabase database setup

Apply the SQL files in `migrations/` to the project's Supabase database before deploying the server changes. The character version column and trigger are required for atomic compare-and-update writes; without them, mutations return an explicit migration-required error instead of silently dropping state.

The version trigger increments `characters.version` on every update. API mutations compare the version they read with the stored version, so concurrent changes conflict rather than overwriting one another.
