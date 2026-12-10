# Cabinet d'Orthophonie Imane Rghioui

React + Express + tRPC + Drizzle (MySQL). No third-party platform: you host it, you own the data.

## Run

```
pnpm install
cp .env.example .env     # then fill it in
pnpm hash-password       # prompts for a password, prints OWNER_PASSWORD_HASH
pnpm db:migrate          # creates the tables
pnpm dev
```

- `pnpm build` / `pnpm start`: production build and server.
- `pnpm check` / `pnpm test`: types and tests.

## What needs configuring

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | MySQL. Bookings are only ever stored here: without it the server refuses bookings. |
| `OWNER_EMAIL`, `OWNER_PASSWORD_HASH`, `SESSION_SECRET` | The professional area login. One account; sessions last 12 hours. |
| `NOTIFY_WEBHOOK_URL` | Optional ntfy URL for booking alerts. Alerts carry no patient data unless `NOTIFY_INCLUDE_DETAILS=true`. |

Opening hours, services, rules, contact details and closures are edited from the dashboard (Réglages) and stored in the database. `shared/booking.ts` only holds the defaults used before the first save.

### Public URL
Set `SITE_URL` (e.g. `https://yourdomain.ma`) in production so canonical links, the sitemap and share images use your real domain.

## Deploy

**Docker (recommended)**: `docker-compose.yml` runs the site and MySQL together; migrations are applied automatically at every start.

```
cp .env.example .env      # fill OWNER_EMAIL, OWNER_PASSWORD_HASH, SESSION_SECRET, SITE_URL, DB_PASSWORD
docker compose up -d --build
```

The app listens on `127.0.0.1:3000` only: put a reverse proxy with HTTPS in front (Caddy: `yourdomain.ma { reverse_proxy 127.0.0.1:3000 }` gets a certificate by itself). Health check: `/api/health`.

**Without Docker**: `pnpm build`, then `pnpm db:migrate:prod && pnpm start` with the variables above in the environment.

**Backups**: the only data is the MySQL database. `docker compose exec db sh -c 'mysqldump -u imane -p"$MYSQL_PASSWORD" imane' > backup.sql` daily, kept off the server.

**Before going live**: set the real opening hours in Réglages, the Google Maps link, and `SITE_URL`.
