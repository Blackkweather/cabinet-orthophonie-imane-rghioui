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

Opening hours, services and the cabinet WhatsApp number live in `shared/booking.ts`.

### Public URL
Set `SITE_URL` (e.g. `https://yourdomain.ma`) in production so canonical links, the sitemap and share images use your real domain.
