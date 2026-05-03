import { useState, useRef, useEffect } from "react";
import { useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetConversation,
  useGetSettings,
  useSendMessage,
  useListModels,
  getListConversationsQueryKey,
  getGetConversationQueryKey,
  getGetStatsQueryKey,
} from "@workspace/api-client-react";
import { Sidebar } from "@/components/Sidebar";
import { MessageBubble, TypingIndicator } from "@/components/MessageBubble";
import { ChatInput } from "@/components/ChatInput";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const SUGGESTIONS = [
  "Explain quantum computing in simple terms",
  "اشرح لي كيف يعمل الذكاء الاصطناعي",
  "Write a Python function to sort a list",
  "ما هي أفضل الممارسات في تطوير البرمجيات؟",
];

export default function ChatPage() {
  const params = useParams<{ id?: string }>();
  const conversationId = params?.id;
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [currentModel, setCurrentModel] = useState("gpt-4o-mini");
  const [currentProvider, setCurrentProvider] = useState("openai");
  const [localMessages, setLocalMessages] = useState<Array<{
    id: string; role: "user" | "assistant"; content: string; createdAt: string; image?: string | null;
  }>>([]);

  const { data: settings } = useGetSettings();
  const { data: models = [] } = useListModels();
  const { data: conversation } = useGetConversation(
    conversationId ?? "",
    { query: { enabled: !!conversationId, queryKey: getGetConversationQueryKey(conversationId ?? "") } }
  );
  const sendMessage = useSendMessage();

  useEffect(() => {
    if (settings) {
      setCurrentModel(settings.defaultModel);
      setCurrentProvider(settings.defaultProvider);
    }
  }, [settings]);

  useEffect(() => {
    if (!conversation?.model) return;
    setCurrentModel(conversation.model);
    setCurrentProvider(conversation.provider);
  }, [conversation?.model, conversation?.provider]);

  useEffect(() => {
    if (conversation?.messages) {
      setLocalMessages(conversation.messages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
        createdAt: typeof m.createdAt === "string" ? m.createdAt : m.createdAt.toISOString(),
      })));
    } else if (!conversationId) {
      setLocalMessages([]);
    }
  }, [conversation?.messages, conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, isTyping]);

  const handleSend = async (content: string, model: string, provider: string, image?: string | null) => {
    if (!conversationId) return;

    const userMsg = {
      id: crypto.randomUUID(),
      role: "user" as const,
      content,
      image,
      createdAt: new Date().toISOString(),
    };
    setLocalMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const response = await sendMessage.mutateAsync({
        id: conversationId,
        data: { content: image ? `${content}\n\n[Attached image included in UI only]` : content, model, provider },
      });

      const assistantMsg = {
        id: response.id,
        role: "assistant" as const,
        content: response.content,
        createdAt: typeof response.createdAt === "string" ? response.createdAt : response.createdAt.toISOString(),
      };
      setLocalMessages((prev) => [...prev, assistantMsg]);

      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(conversationId) });
      queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
    } catch {
      setLocalMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant" as const,
          content: "**Error:** Failed to get a response. Please check your API key in Settings.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const defaultModel = settings?.defaultModel ?? "gpt-4o-mini";
  const defaultProvider = settings?.defaultProvider ?? "openai";
  const hasApiKey = models.some((m) => m.available);

  const themeIcon = theme === "dark" ? <Moon className="w-3.5 h-3.5" /> : theme === "light" ? <Sun className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />;
  const nextTheme = theme === "dark" ? "light" : theme === "light" ? "system" : "dark";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar
        activeConversationId={conversationId}
        defaultModel={currentModel}
        defaultProvider={currentProvider}
        onNewChat={() => setLocalMessages([])}
      />

      <main className="flex flex-col flex-1 min-w-0 h-full">
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            {conversation && (
              <h1 className="text-sm font-semibold text-foreground truncate max-w-xs">
                {conversation.title}
              </h1>
            )}
            {!conversation && (
              <span className="text-sm font-semibold text-foreground">New Conversation</span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
            onClick={() => setTheme(nextTheme)}
            title={`Switch to ${nextTheme} mode`}
          >
            {themeIcon}
          </Button>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-6">
          {!conversationId && (
            <div className="flex flex-col items-center justify-center h-full gap-6 pb-12">
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">How can I help you?</h2>
                <p className="text-sm text-muted-foreground text-center max-w-xs">
                  {hasApiKey
                    ? "Start a new chat or pick a suggestion below"
                    : "Add your API key in Settings to start chatting"}
                </p>
              </div>
              {hasApiKey && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      className="text-left px-4 py-3 rounded-xl border border-border bg-card hover:bg-accent hover:border-primary/30 transition-colors text-sm text-foreground"
                      onClick={async () => {
                        const newConvo = await fetch("/api/conversations", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ model: currentModel, provider: currentProvider, title: s }),
                        }).then((r) => r.json());
                        window.history.pushState({}, "", `${import.meta.env.BASE_URL}c/${newConvo.id}`);
                        window.dispatchEvent(new PopStateEvent("popstate"));
                        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {localMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              model={currentModel}
              provider={currentProvider}
            />
          ))}

          {isTyping && <TypingIndicator model={currentModel} />}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        {conversationId && (
          <div className="px-4 md:px-8 pb-5 pt-2 shrink-0">
            <ChatInput
              onSend={handleSend}
              disabled={isTyping || sendMessage.isPending}
              model={currentModel}
              provider={currentProvider}
              onModelChange={(m, p) => { setCurrentModel(m); setCurrentProvider(p); }}
            />
            <p className="text-[10px] text-muted-foreground text-center mt-2">
              AI can make mistakes. Always verify important information.
            </p>
          </div>
        )}

        {!conversationId && hasApiKey && (
          <div className="px-4 md:px-8 pb-5 pt-2 shrink-0">
            <div className="text-center text-xs text-muted-foreground py-3">
              Select or create a conversation from the sidebar to start chatting
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
