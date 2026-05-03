import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: text("id").primaryKey().default("singleton"),
  openaiApiKey: text("openai_api_key"),
  anthropicApiKey: text("anthropic_api_key"),
  googleApiKey: text("google_api_key"),
  openrouterApiKey: text("openrouter_api_key"),
  nvidiaApiKey: text("nvidia_api_key"),
  huggingfaceApiKey: text("huggingface_api_key"),
  defaultModel: text("default_model").notNull().default("gpt-4o-mini"),
  defaultProvider: text("default_provider").notNull().default("openai"),
  theme: text("theme").notNull().default("dark").$type<"light" | "dark" | "system">(),
  language: text("language").notNull().default("auto").$type<"en" | "ar" | "auto">(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ updatedAt: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
