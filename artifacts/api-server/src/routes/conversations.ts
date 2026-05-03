import { Router } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable } from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import {
  CreateConversationBody,
  UpdateConversationBody,
  GetConversationParams,
  UpdateConversationParams,
  DeleteConversationParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/conversations", async (req, res) => {
  const convos = await db
    .select({
      id: conversationsTable.id,
      title: conversationsTable.title,
      model: conversationsTable.model,
      provider: conversationsTable.provider,
      createdAt: conversationsTable.createdAt,
      updatedAt: conversationsTable.updatedAt,
      messageCount: count(messagesTable.id),
    })
    .from(conversationsTable)
    .leftJoin(messagesTable, eq(messagesTable.conversationId, conversationsTable.id))
    .groupBy(conversationsTable.id)
    .orderBy(desc(conversationsTable.updatedAt));

  res.json(convos);
});

router.post("/conversations", async (req, res) => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { title, model, provider, systemPrompt } = parsed.data;
  const id = randomUUID();

  const [convo] = await db
    .insert(conversationsTable)
    .values({ id, title: title ?? "New Chat", model, provider, systemPrompt })
    .returning();

  res.status(201).json({ ...convo, messageCount: 0 });
});

router.get("/conversations/stats", async (req, res) => {
  const [stats] = await db
    .select({
      totalConversations: count(conversationsTable.id),
    })
    .from(conversationsTable);

  const [msgStats] = await db
    .select({
      totalMessages: count(messagesTable.id),
      totalTokens: sql<number>`COALESCE(SUM(${messagesTable.tokens}), 0)`.mapWith(Number),
    })
    .from(messagesTable);

  const modelsUsed = await db
    .selectDistinct({ model: conversationsTable.model })
    .from(conversationsTable);

  res.json({
    totalConversations: stats.totalConversations,
    totalMessages: msgStats.totalMessages,
    totalTokens: msgStats.totalTokens,
    modelsUsed: modelsUsed.map((m) => m.model),
  });
});

router.get("/conversations/:id", async (req, res) => {
  const { id } = req.params;

  const [convo] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, id));

  if (!convo) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(messagesTable.createdAt);

  res.json({ ...convo, messages });
});

router.patch("/conversations/:id", async (req, res) => {
  const { id } = req.params;
  const parsed = UpdateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { title } = parsed.data;

  const [updated] = await db
    .update(conversationsTable)
    .set({ title, updatedAt: new Date() })
    .where(eq(conversationsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const [{ messageCount }] = await db
    .select({ messageCount: count(messagesTable.id) })
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, id));

  res.json({ ...updated, messageCount });
});

router.delete("/conversations/:id", async (req, res) => {
  const { id } = req.params;

  await db.delete(conversationsTable).where(eq(conversationsTable.id, id));
  res.status(204).end();
});

export default router;
