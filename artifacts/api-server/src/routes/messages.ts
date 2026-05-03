import { Router } from "express";
import { db } from "@workspace/db";
import { messagesTable, conversationsTable, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { SendMessageBody } from "@workspace/api-zod";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

async function getSettings() {
  const [settings] = await db.select().from(settingsTable).where(eq(settingsTable.id, "singleton"));
  return settings ?? null;
}

async function callOpenAI(apiKey: string, model: string, messages: ChatMessage[]) {
  const client = new OpenAI({ apiKey });
  const response = await client.chat.completions.create({ model, messages });
  return {
    content: response.choices[0]?.message?.content ?? "",
    tokens: response.usage?.total_tokens ?? 0,
  };
}

async function callAnthropic(apiKey: string, model: string, messages: ChatMessage[]) {
  const client = new Anthropic({ apiKey });
  const systemText = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  const chatMessages = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    system: systemText || undefined,
    messages: chatMessages,
  });
  return {
    content: response.content[0]?.type === "text" ? response.content[0].text : "",
    tokens: (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0),
  };
}

async function callGoogle(apiKey: string, model: string, messages: ChatMessage[]) {
  const client = new GoogleGenerativeAI(apiKey);
  const genModel = client.getGenerativeModel({ model });
  const history = messages
    .slice(0, -1)
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const lastMessage = messages[messages.length - 1];
  const chat = genModel.startChat({ history });
  const response = await chat.sendMessage(lastMessage?.content ?? "");
  return {
    content: response.response.text(),
    tokens: response.response.usageMetadata?.totalTokenCount ?? 0,
  };
}

async function callGroq(apiKey: string, model: string, messages: ChatMessage[]) {
  const client = new OpenAI({
    apiKey,
    baseURL: "https://api.groq.com/openai/v1",
  });
  const response = await client.chat.completions.create({ model, messages, max_tokens: 4096 });
  return {
    content: response.choices[0]?.message?.content ?? "",
    tokens: response.usage?.total_tokens ?? 0,
  };
}

// Ollama local models (OpenAI-compatible)
async function callOllama(model: string, messages: ChatMessage[]) {
  const client = new OpenAI({
    apiKey: "ollama",
    baseURL: "http://localhost:11434/v1",
  });
  const response = await client.chat.completions.create({ model, messages });
  return {
    content: response.choices[0]?.message?.content ?? "",
    tokens: response.usage?.total_tokens ?? 0,
  };
}

// OpenRouter uses OpenAI-compatible API
async function callOpenRouter(apiKey: string, model: string, messages: ChatMessage[]) {
  const client = new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "https://azizgpt.app",
      "X-Title": "AzizGPT",
    },
  });
  const response = await client.chat.completions.create({ model, messages });
  return {
    content: response.choices[0]?.message?.content ?? "",
    tokens: response.usage?.total_tokens ?? 0,
  };
}

// NVIDIA NIM uses OpenAI-compatible API
async function callNvidia(apiKey: string, model: string, messages: ChatMessage[]) {
  const client = new OpenAI({
    apiKey,
    baseURL: "https://integrate.api.nvidia.com/v1",
  });
  const response = await client.chat.completions.create({ model, messages, max_tokens: 4096 });
  return {
    content: response.choices[0]?.message?.content ?? "",
    tokens: response.usage?.total_tokens ?? 0,
  };
}

// HuggingFace Inference API (OpenAI-compatible endpoint)
async function callHuggingFace(apiKey: string, model: string, messages: ChatMessage[]) {
  const client = new OpenAI({
    apiKey,
    baseURL: "https://api-inference.huggingface.co/v1",
  });
  const response = await client.chat.completions.create({ model, messages, max_tokens: 2048 });
  return {
    content: response.choices[0]?.message?.content ?? "",
    tokens: response.usage?.total_tokens ?? 0,
  };
}

router.get("/conversations/:id/messages", async (req, res) => {
  const { id } = req.params;
  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(messagesTable.createdAt);
  res.json(messages);
});

router.post("/conversations/:id/messages", async (req, res) => {
  const { id } = req.params;
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const [convo] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, id));
  if (!convo) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const settings = await getSettings();
  const provider = parsed.data.provider ?? convo.provider;
  const model = parsed.data.model ?? convo.model;

  await db.insert(messagesTable).values({
    id: randomUUID(),
    conversationId: id,
    role: "user",
    content: parsed.data.content,
  });

  const previousMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(messagesTable.createdAt);

  const chatHistory: ChatMessage[] = [];
  if (convo.systemPrompt) chatHistory.push({ role: "system", content: convo.systemPrompt });
  for (const msg of previousMessages) {
    chatHistory.push({ role: msg.role as "user" | "assistant" | "system", content: msg.content });
  }

  let aiContent = "";
  let tokens = 0;

  try {
    if (provider === "openai") {
      if (!settings?.openaiApiKey) throw new Error("OpenAI API key not configured. Add it in Settings.");
      ({ content: aiContent, tokens } = await callOpenAI(settings.openaiApiKey, model, chatHistory));
    } else if (provider === "anthropic") {
      if (!settings?.anthropicApiKey) throw new Error("Anthropic API key not configured. Add it in Settings.");
      ({ content: aiContent, tokens } = await callAnthropic(settings.anthropicApiKey, model, chatHistory));
    } else if (provider === "google") {
      if (!settings?.googleApiKey) throw new Error("Google API key not configured. Add it in Settings.");
      ({ content: aiContent, tokens } = await callGoogle(settings.googleApiKey, model, chatHistory));
    } else if (provider === "groq") {
      if (!(settings as any)?.groqApiKey) throw new Error("Groq API key not configured. Add it in Settings.");
      ({ content: aiContent, tokens } = await callGroq((settings as any).groqApiKey, model, chatHistory));
    } else if (provider === "openrouter") {
      if (!settings?.openrouterApiKey) throw new Error("OpenRouter API key not configured. Add it in Settings.");
      ({ content: aiContent, tokens } = await callOpenRouter(settings.openrouterApiKey, model, chatHistory));
    } else if (provider === "nvidia") {
      if (!settings?.nvidiaApiKey) throw new Error("NVIDIA API key not configured. Add it in Settings.");
      ({ content: aiContent, tokens } = await callNvidia(settings.nvidiaApiKey, model, chatHistory));
    } else if (provider === "huggingface") {
      if (!settings?.huggingfaceApiKey) throw new Error("HuggingFace API key not configured. Add it in Settings.");
      ({ content: aiContent, tokens } = await callHuggingFace(settings.huggingfaceApiKey, model, chatHistory));
    } else if (provider === "ollama") {
      ({ content: aiContent, tokens } = await callOllama(model, chatHistory));
    } else {
      throw new Error(`Unknown provider: ${provider}`);
    }
  } catch (err: any) {
    aiContent = `**Error:** ${err.message}`;
  }

  const [assistantMsg] = await db
    .insert(messagesTable)
    .values({ id: randomUUID(), conversationId: id, role: "assistant", content: aiContent, tokens })
    .returning();

  await db.update(conversationsTable).set({ updatedAt: new Date() }).where(eq(conversationsTable.id, id));

  if (previousMessages.length === 1) {
    await db
      .update(conversationsTable)
      .set({ title: parsed.data.content.slice(0, 60) })
      .where(eq(conversationsTable.id, id));
  }

  res.json(assistantMsg);
});

export default router;
