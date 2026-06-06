import { pgTable, text, uuid, jsonb, timestamp } from "drizzle-orm/pg-core";

export const platformSettingsTable = pgTable("platform_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  platform: text("platform").unique().notNull(),
  credentials: jsonb("credentials").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PlatformSettings = typeof platformSettingsTable.$inferSelect;
export type PlatformCredentials = Record<string, string>;
