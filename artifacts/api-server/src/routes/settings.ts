import { Router } from "express";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router = Router();

const AVAILABLE_MODELS = [
  // OpenAI
  { id: "gpt-4o", name: "GPT-4o", provider: "openai", description: "Most capable OpenAI model", contextWindow: 128000 },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "openai", description: "Fast and affordable", contextWindow: 128000 },
  { id: "gpt-4-turbo", name: "GPT-4 Turbo", provider: "openai", description: "Powerful GPT-4 with large context", contextWindow: 128000 },
  { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo", provider: "openai", description: "Fast and cost-effective", contextWindow: 16385 },
  // Anthropic
  { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", provider: "anthropic", description: "Best Anthropic model", contextWindow: 200000 },
  { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku", provider: "anthropic", description: "Fast and affordable", contextWindow: 200000 },
  { id: "claude-3-opus-20240229", name: "Claude 3 Opus", provider: "anthropic", description: "Most intelligent Claude model", contextWindow: 200000 },
  // Google
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", provider: "google", description: "Google's fastest model", contextWindow: 1000000 },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", provider: "google", description: "Google's most capable model", contextWindow: 2000000 },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", provider: "google", description: "Google's fast and versatile model", contextWindow: 1000000 },
  // Groq
  { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B", provider: "groq", description: "Fast Groq-hosted Llama model", contextWindow: 131072 },
  { id: "llama-3.1-8b-instant", name: "Llama 3.1 8B Instant", provider: "groq", description: "Ultra-fast Groq model", contextWindow: 131072 },
  { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B", provider: "groq", description: "Mixture-of-experts model via Groq", contextWindow: 32768 },
  // OpenRouter
  { id: "openai/gpt-4o", name: "GPT-4o (OpenRouter)", provider: "openrouter", description: "GPT-4o via OpenRouter", contextWindow: 128000 },
  { id: "anthropic/claude-3.5-sonnet", name: "Claude 3.5 Sonnet (OpenRouter)", provider: "openrouter", description: "Claude 3.5 via OpenRouter", contextWindow: 200000 },
  { id: "meta-llama/llama-3.3-70b-instruct", name: "Llama 3.3 70B", provider: "openrouter", description: "Meta Llama 3.3 via OpenRouter", contextWindow: 128000 },
  { id: "deepseek/deepseek-r1", name: "DeepSeek R1", provider: "openrouter", description: "DeepSeek R1 reasoning model via OpenRouter", contextWindow: 64000 },
  { id: "mistralai/mistral-large", name: "Mistral Large", provider: "openrouter", description: "Mistral Large via OpenRouter", contextWindow: 128000 },
  { id: "google/gemini-2.0-flash-exp:free", name: "Gemini 2.0 Flash (Free)", provider: "openrouter", description: "Free Gemini 2.0 Flash via OpenRouter", contextWindow: 1000000 },
  // NVIDIA
  { id: "nvidia/llama-3.1-nemotron-ultra-253b-v1", name: "Nemotron Ultra 253B", provider: "nvidia", description: "NVIDIA's most powerful model", contextWindow: 128000 },
  { id: "nvidia/llama-3.3-nemotron-super-49b-v1", name: "Nemotron Super 49B", provider: "nvidia", description: "NVIDIA Nemotron Super model", contextWindow: 128000 },
  { id: "meta/llama-3.3-70b-instruct", name: "Llama 3.3 70B (NVIDIA)", provider: "nvidia", description: "Meta Llama 3.3 via NVIDIA", contextWindow: 128000 },
  { id: "meta/llama-3.1-8b-instruct", name: "Llama 3.1 8B (NVIDIA)", provider: "nvidia", description: "Fast Llama 3.1 8B via NVIDIA", contextWindow: 128000 },
  { id: "mistralai/mistral-7b-instruct-v0.3", name: "Mistral 7B (NVIDIA)", provider: "nvidia", description: "Mistral 7B via NVIDIA", contextWindow: 32768 },
  { id: "microsoft/phi-3-mini-128k-instruct", name: "Phi-3 Mini (NVIDIA)", provider: "nvidia", description: "Microsoft Phi-3 Mini via NVIDIA", contextWindow: 128000 },
  // HuggingFace
  { id: "Qwen/Qwen2.5-72B-Instruct", name: "Qwen 2.5 72B", provider: "huggingface", description: "Qwen 2.5 72B Instruct", contextWindow: 131072 },
  { id: "meta-llama/Llama-3.3-70B-Instruct", name: "Llama 3.3 70B (HF)", provider: "huggingface", description: "Meta Llama 3.3 70B via HuggingFace", contextWindow: 128000 },
  { id: "mistralai/Mistral-7B-Instruct-v0.3", name: "Mistral 7B (HF)", provider: "huggingface", description: "Mistral 7B via HuggingFace", contextWindow: 32768 },
  { id: "microsoft/Phi-3.5-mini-instruct", name: "Phi-3.5 Mini (HF)", provider: "huggingface", description: "Microsoft Phi-3.5 Mini via HuggingFace", contextWindow: 128000 },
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
    groqApiKey: (settings as any).groqApiKey ? "***configured***" : "",
    openrouterApiKey: settings.openrouterApiKey ? "***configured***" : "",
    nvidiaApiKey: settings.nvidiaApiKey ? "***configured***" : "",
    huggingfaceApiKey: settings.huggingfaceApiKey ? "***configured***" : "",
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

  await getOrCreateSettings();
  const updates: Record<string, any> = { updatedAt: new Date() };

  if (parsed.data.openaiApiKey !== undefined) updates.openaiApiKey = parsed.data.openaiApiKey || null;
  if (parsed.data.anthropicApiKey !== undefined) updates.anthropicApiKey = parsed.data.anthropicApiKey || null;
  if (parsed.data.googleApiKey !== undefined) updates.googleApiKey = parsed.data.googleApiKey || null;
  if (parsed.data.groqApiKey !== undefined) updates.groqApiKey = parsed.data.groqApiKey || null;
  if (parsed.data.openrouterApiKey !== undefined) updates.openrouterApiKey = parsed.data.openrouterApiKey || null;
  if (parsed.data.nvidiaApiKey !== undefined) updates.nvidiaApiKey = parsed.data.nvidiaApiKey || null;
  if (parsed.data.huggingfaceApiKey !== undefined) updates.huggingfaceApiKey = parsed.data.huggingfaceApiKey || null;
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
    groqApiKey: (updated as any).groqApiKey ? "***configured***" : "",
    openrouterApiKey: updated.openrouterApiKey ? "***configured***" : "",
    nvidiaApiKey: updated.nvidiaApiKey ? "***configured***" : "",
    huggingfaceApiKey: updated.huggingfaceApiKey ? "***configured***" : "",
    defaultModel: updated.defaultModel,
    defaultProvider: updated.defaultProvider,
    theme: updated.theme,
    language: updated.language,
  });
});

async function getOllamaModels(): Promise<Array<{ id: string; name: string; provider: string; description: string; available: boolean }>> {
  try {
    const resp = await fetch("http://localhost:11434/api/tags", { signal: AbortSignal.timeout(2000) });
    if (!resp.ok) return [];
    const data = await resp.json() as { models?: Array<{ name: string }> };
    return (data.models ?? []).map((m) => ({
      id: m.name,
      name: m.name,
      provider: "ollama",
      description: "Local Ollama model",
      available: true,
    }));
  } catch {
    return [];
  }
}

router.get("/models", async (req, res) => {
  const settings = await getOrCreateSettings();
  const cloudModels = AVAILABLE_MODELS.map((m) => ({
    ...m,
    available:
      (m.provider === "openai" && !!settings.openaiApiKey) ||
      (m.provider === "anthropic" && !!settings.anthropicApiKey) ||
      (m.provider === "google" && !!settings.googleApiKey) ||
      (m.provider === "groq" && !!(settings as any).groqApiKey) ||
      (m.provider === "openrouter" && !!settings.openrouterApiKey) ||
      (m.provider === "nvidia" && !!settings.nvidiaApiKey) ||
      (m.provider === "huggingface" && !!settings.huggingfaceApiKey),
  }));
  const ollamaModels = await getOllamaModels();
  res.json([...cloudModels, ...ollamaModels]);
});

export default router;
