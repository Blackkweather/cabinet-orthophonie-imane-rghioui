# Cabinet d'Orthophonie Imane Rghioui

React + Express + tRPC + Drizzle (Postgres). No third-party platform: you host it, you own the data.

## Run

```
pnpm install
cp .env.example .env     # then fill it in
pnpm hash-password       # prompts for a password, prints OWNER_PASSWORD_HASH
pnpm db:migrate:prod     # creates the tables (build first: pnpm build)
pnpm dev
```

- `pnpm build` / `pnpm start`: production build and server.
- `pnpm check` / `pnpm test`: types and tests.

## What needs configuring

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon works well; `pglite://./.data/pglite` runs a local one with nothing to install). Bookings are only ever stored here: without it the server refuses bookings. |
| `OWNER_EMAIL`, `OWNER_PASSWORD_HASH`, `SESSION_SECRET` | The professional area login. One account; sessions last 12 hours. |
| `NOTIFY_WEBHOOK_URL` | Optional ntfy URL for booking alerts. Alerts carry no patient data unless `NOTIFY_INCLUDE_DETAILS=true`. |

Opening hours, services, rules, contact details and closures are edited from the dashboard (Réglages) and stored in the database. `shared/booking.ts` only holds the defaults used before the first save.

### Public URL
Set `SITE_URL` (e.g. `https://yourdomain.ma`) in production so canonical links, the sitemap and share images use your real domain.

## Deploy

**Docker (recommended)**: `docker-compose.yml` runs the site and Postgres together; migrations are applied automatically at every start.

```
cp .env.example .env      # fill OWNER_EMAIL, OWNER_PASSWORD_HASH, SESSION_SECRET, SITE_URL, DB_PASSWORD
docker compose up -d --build
```

The app listens on `127.0.0.1:3000` only: put a reverse proxy with HTTPS in front (Caddy: `yourdomain.ma { reverse_proxy 127.0.0.1:3000 }` gets a certificate by itself). Health check: `/api/health`.

**Without Docker**: `pnpm build`, then `pnpm db:migrate:prod && pnpm start` with the variables above in the environment.

**Vercel + Neon**: `vercel.json` builds the site as a serverless function; the Neon integration provides `DATABASE_URL`, and the build applies the migrations.

**Backups**: the only data is the database. With Neon, use its point-in-time restore; with Docker, `docker compose exec db pg_dump -U imane imane > backup.sql` daily, kept off the server.

**Editing the site**: texts, photos and Google titles are edited from the dashboard (tab "Contenu du site"). Photos are stored in the database (resized in the browser, served at `/media/<id>`). See [HANDOVER.md](HANDOVER.md) for ownership, accounts, domain and backups.

**Before going live**: set the real opening hours in Réglages, the Google Maps link, and `SITE_URL`.
