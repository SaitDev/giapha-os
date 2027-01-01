# Cloudflare deployment

This fork uses the standard OpenNext/Cloudflare setup: checked-in
`wrangler.jsonc` and `open-next.config.ts`, normal package scripts, and dependencies
in the root manifest and Bun lockfile. There is no custom Cloudflare build script,
source rewriting, temporary checkout or generated deployment configuration.

## Production settings

Configure Cloudflare Workers Builds with repository root `/` and production
branch `cloudflare`:

| Setting | Command                     |
| ------- | --------------------------- |
| Build   | `bun run build:cloudflare`  |
| Deploy  | `bun run deploy:cloudflare` |

OpenNext invokes the app's normal `build` script, then adapts its output to the
standard `.open-next/` folder. The deploy command uses OpenNext's normal deployment
flow, including its cache handling; it does not rebuild an already-built app.
Cloudflare installs the dependencies using the committed root Bun lockfile.

The config names Worker `giapha-os` and R2 cache bucket
`giapha-os-opennext-cache`. That bucket must already exist. If the Worker is ever
renamed, update both `name` and `services[].service` in `wrangler.jsonc`; update the
bucket name separately if its name changes. No configuration names are hidden in
custom scripts.

`keep_vars: true` preserves ordinary runtime variables set in the dashboard when
deploying; server secrets stay in Cloudflare. The config declares R2 caching,
Images, static assets and the Worker self-reference. For an ordinary local Workers
preview, build first and then run `bun run dev:cloudflare`.

## SQL packaging

The only custom generator is `scripts/databaseSql.mjs`. It reads
`docs/schema.sql` and all SQL migrations, in sorted order, and generates a module
that the setup page and migration actions import. SQL is available inside the
server bundle without a runtime source filesystem. New migrations are included
on the next build; missing SQL fails the build. Generated files are ignored by Git.

Use the normal package scripts for development, building, testing and type
checking; they generate the SQL first, including for the desktop build's
whole-project type check. For a direct individual test command on a fresh
checkout, run `bun run db:bundle` first. Avoid invoking `next build` directly.
This SQL packaging also works with the normal Node.js/Vercel/Docker build path.

Account creation, permissions, admin assignment and migration transactions remain
upstream behavior. Recovery of accounts registered before setup is separate from
this packaging change.

## Environment variables and initialization

Use upstream `.env.example` for the app's variables. Put `NEXT_PUBLIC_*` values in
build and runtime variables; keep server credentials in runtime secrets.
`SUPABASE_DB_URL` must be the same Supabase project's PostgreSQL **Session pooler**
connection string. After deployment, open `/setup` and choose **Install the database**.

Hosted branch Previews are separate from `dev:cloudflare`, which is a local
preview. Branch filtering and preview-specific bindings, variables and secrets
still need configuration; this production setup does not yet define a `previews`
block. Configure and test that separately before enabling automatic preview builds.

## Upstream updates and checks

Most Cloudflare changes are in new files and added package entries. The setup
page and migration actions have small explicit changes to use one shared SQL
registry. Next.js configuration, upstream tests and upstream guides are unchanged.
The root lockfile changes are normal generated dependency changes, not custom
build logic.

Merge upstream normally, resolve any actual source/dependency conflicts, and run:

```bash
bun install --frozen-lockfile
bun run db:bundle
bun test scripts/databaseSql.test.ts utils/migrationActions.test.ts
bun run typecheck
bun run build:cloudflare
```

Then verify `/setup` in the Workers runtime. OpenNext/Wrangler versions are pinned
for repeatable builds and should be upgraded deliberately with testing. This is
standard tooling, not a guarantee that every future upstream/framework release
will work without maintenance.
