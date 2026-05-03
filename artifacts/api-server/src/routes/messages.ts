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

async function getSettings() {
  const [settings] = await db.select().from(settingsTable).where(eq(settingsTable.id, "singleton"));
  return settings ?? null;
}

async function callOpenAI(apiKey: string, model: string, messages: Array<{ role: "user" | "assistant" | "system"; content: string }>) {
  const client = new OpenAI({ apiKey });
  const response = await client.chat.completions.create({
    model,
    messages,
  });
  const content = response.choices[0]?.message?.content ?? "";
  const tokens = response.usage?.total_tokens ?? 0;
  return { content, tokens };
}

async function callAnthropic(apiKey: string, model: string, messages: Array<{ role: "user" | "assistant" | "system"; content: string }>) {
  const client = new Anthropic({ apiKey });
  const systemMessages = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  const chatMessages = messages.filter((m) => m.role !== "system").map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    system: systemMessages || undefined,
    messages: chatMessages,
  });

  const content = response.content[0]?.type === "text" ? response.content[0].text : "";
  const tokens = (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0);
  return { content, tokens };
}

async function callGoogle(apiKey: string, model: string, messages: Array<{ role: "user" | "assistant" | "system"; content: string }>) {
  const client = new GoogleGenerativeAI(apiKey);
  const genModel = client.getGenerativeModel({ model });

  const history = messages.slice(0, -1)
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const lastMessage = messages[messages.length - 1];
  const chat = genModel.startChat({ history });
  const response = await chat.sendMessage(lastMessage?.content ?? "");
  const content = response.response.text();
  const tokens = response.response.usageMetadata?.totalTokenCount ?? 0;
  return { content, tokens };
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

  const userMsgId = randomUUID();
  await db.insert(messagesTable).values({
    id: userMsgId,
    conversationId: id,
    role: "user",
    content: parsed.data.content,
  });

  const previousMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(messagesTable.createdAt);

  const chatHistory: Array<{ role: "user" | "assistant" | "system"; content: string }> = [];
  if (convo.systemPrompt) {
    chatHistory.push({ role: "system", content: convo.systemPrompt });
  }
  for (const msg of previousMessages) {
    chatHistory.push({ role: msg.role as "user" | "assistant" | "system", content: msg.content });
  }

  let aiContent = "";
  let tokens = 0;

  try {
    if (provider === "openai") {
      const apiKey = settings?.openaiApiKey;
      if (!apiKey) throw new Error("OpenAI API key not configured. Please add your API key in Settings.");
      const result = await callOpenAI(apiKey, model, chatHistory);
      aiContent = result.content;
      tokens = result.tokens;
    } else if (provider === "anthropic") {
      const apiKey = settings?.anthropicApiKey;
      if (!apiKey) throw new Error("Anthropic API key not configured. Please add your API key in Settings.");
      const result = await callAnthropic(apiKey, model, chatHistory);
      aiContent = result.content;
      tokens = result.tokens;
    } else if (provider === "google") {
      const apiKey = settings?.googleApiKey;
      if (!apiKey) throw new Error("Google API key not configured. Please add your API key in Settings.");
      const result = await callGoogle(apiKey, model, chatHistory);
      aiContent = result.content;
      tokens = result.tokens;
    } else {
      throw new Error(`Unknown provider: ${provider}`);
    }
  } catch (err: any) {
    aiContent = `**Error:** ${err.message}`;
  }

  const assistantMsgId = randomUUID();
  const [assistantMsg] = await db
    .insert(messagesTable)
    .values({
      id: assistantMsgId,
      conversationId: id,
      role: "assistant",
      content: aiContent,
      tokens,
    })
    .returning();

  await db
    .update(conversationsTable)
    .set({ updatedAt: new Date() })
    .where(eq(conversationsTable.id, id));

  const messageCount = previousMessages.length + 1;
  if (messageCount === 1) {
    const title = parsed.data.content.slice(0, 60);
    await db.update(conversationsTable).set({ title }).where(eq(conversationsTable.id, id));
  }

  res.json(assistantMsg);
});

export default router;
