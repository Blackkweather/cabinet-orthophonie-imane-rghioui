// Read at use time so tests and deploys can change the environment.
export const ENV = {
  get databaseUrl() { return process.env.DATABASE_URL ?? ""; },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  /** Signs session cookies. At least 32 random characters. */
  get sessionSecret() { return process.env.SESSION_SECRET ?? ""; },
  /** The one account allowed into the professional area. */
  get ownerEmail() { return process.env.OWNER_EMAIL ?? ""; },
  /** Output of `pnpm hash-password`. Never store the plain password. */
  get ownerPasswordHash() { return process.env.OWNER_PASSWORD_HASH ?? ""; },
  /** Optional ntfy-compatible URL (self-hostable) that receives booking alerts. */
  get notifyWebhookUrl() { return process.env.NOTIFY_WEBHOOK_URL ?? ""; },
  /** Set to "true" to include patient name and phone in alerts (default: reference, date, time only). */
  get notifyIncludeDetails() { return process.env.NOTIFY_INCLUDE_DETAILS === "true"; },
};
