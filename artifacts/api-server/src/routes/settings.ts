import { Router } from "express";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router = Router();

const AVAILABLE_MODELS = [
  { id: "gpt-4o", name: "GPT-4o", provider: "openai", description: "Most capable OpenAI model", contextWindow: 128000 },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "openai", description: "Fast and affordable", contextWindow: 128000 },
  { id: "gpt-4-turbo", name: "GPT-4 Turbo", provider: "openai", description: "Powerful GPT-4 with large context", contextWindow: 128000 },
  { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo", provider: "openai", description: "Fast and cost-effective", contextWindow: 16385 },
  { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", provider: "anthropic", description: "Best Anthropic model", contextWindow: 200000 },
  { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku", provider: "anthropic", description: "Fast and affordable Anthropic model", contextWindow: 200000 },
  { id: "claude-3-opus-20240229", name: "Claude 3 Opus", provider: "anthropic", description: "Most intelligent Claude model", contextWindow: 200000 },
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", provider: "google", description: "Google's fastest model", contextWindow: 1000000 },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", provider: "google", description: "Google's most capable model", contextWindow: 2000000 },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", provider: "google", description: "Google's fast and versatile model", contextWindow: 1000000 },
];

async function getOrCreateSettings() {
  const [existing] = await db.select().from(settingsTable).where(eq(settingsTable.id, "singleton"));
  if (existing) return existing;

  const [created] = await db
    .insert(settingsTable)
    .values({
      id: "singleton",
      defaultModel: "gpt-4o-mini",
      defaultProvider: "openai",
      theme: "dark",
      language: "auto",
    })
    .onConflictDoUpdate({ target: settingsTable.id, set: { id: "singleton" } })
    .returning();
  return created;
}

router.get("/settings", async (req, res) => {
  const settings = await getOrCreateSettings();
  res.json({
    openaiApiKey: settings.openaiApiKey ? "***configured***" : "",
    anthropicApiKey: settings.anthropicApiKey ? "***configured***" : "",
    googleApiKey: settings.googleApiKey ? "***configured***" : "",
    defaultModel: settings.defaultModel,
    defaultProvider: settings.defaultProvider,
    theme: settings.theme,
    language: settings.language,
  });
});

router.put("/settings", async (req, res) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const current = await getOrCreateSettings();
  const updates: Record<string, any> = { updatedAt: new Date() };

  if (parsed.data.openaiApiKey !== undefined) {
    updates.openaiApiKey = parsed.data.openaiApiKey || null;
  }
  if (parsed.data.anthropicApiKey !== undefined) {
    updates.anthropicApiKey = parsed.data.anthropicApiKey || null;
  }
  if (parsed.data.googleApiKey !== undefined) {
    updates.googleApiKey = parsed.data.googleApiKey || null;
  }
  if (parsed.data.defaultModel !== undefined) updates.defaultModel = parsed.data.defaultModel;
  if (parsed.data.defaultProvider !== undefined) updates.defaultProvider = parsed.data.defaultProvider;
  if (parsed.data.theme !== undefined) updates.theme = parsed.data.theme;
  if (parsed.data.language !== undefined) updates.language = parsed.data.language;

  const [updated] = await db
    .update(settingsTable)
    .set(updates)
    .where(eq(settingsTable.id, "singleton"))
    .returning();

  res.json({
    openaiApiKey: updated.openaiApiKey ? "***configured***" : "",
    anthropicApiKey: updated.anthropicApiKey ? "***configured***" : "",
    googleApiKey: updated.googleApiKey ? "***configured***" : "",
    defaultModel: updated.defaultModel,
    defaultProvider: updated.defaultProvider,
    theme: updated.theme,
    language: updated.language,
  });
});

router.get("/models", async (req, res) => {
  const settings = await getOrCreateSettings();
  const models = AVAILABLE_MODELS.map((m) => ({
    ...m,
    available:
      (m.provider === "openai" && !!settings.openaiApiKey) ||
      (m.provider === "anthropic" && !!settings.anthropicApiKey) ||
      (m.provider === "google" && !!settings.googleApiKey),
  }));
  res.json(models);
});

export default router;
