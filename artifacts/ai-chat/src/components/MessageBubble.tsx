import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useTheme } from "next-themes";
import { cn, detectTextDirection } from "@/lib/utils";
import { Copy, Check } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  image?: string | null;
  createdAt: string | Date;
  model?: string;
  provider?: string;
}

interface MessageBubbleProps {
  message: Message;
  model?: string;
  provider?: string;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="absolute top-2 right-2 p-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors text-white/70 hover:text-white"
      title="Copy code"
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

export function MessageBubble({ message, model, provider }: MessageBubbleProps) {
  const { resolvedTheme } = useTheme();
  const dir = detectTextDirection(message.content);
  const isUser = message.role === "user";

  if (message.role === "system") return null;

  const providerColors: Record<string, string> = {
    openai: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    anthropic: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
    google: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  };

  return (
    <div className={cn("flex gap-3 w-full message-enter", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
          <div className="w-3 h-3 rounded-full bg-primary" />
        </div>
      )}

      <div className={cn("flex flex-col gap-1 max-w-[75%]", isUser && "items-end")}>
        {!isUser && model && (
          <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-md w-fit", providerColors[provider ?? "openai"] ?? providerColors.openai)}>
            {model}
          </span>
        )}

        <div
          dir={dir}
          className={cn(
            "px-4 py-3 rounded-2xl text-sm leading-relaxed",
            isUser ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card border border-border rounded-tl-sm",
            dir === "rtl" && "font-[Noto_Sans_Arabic,system-ui,sans-serif]"
          )}
        >
          {isUser && message.image && (
            <img src={message.image} alt="Attached" className="mb-3 max-h-64 rounded-xl border border-white/20 object-cover" />
          )}
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1.5 prose-headings:mt-3 prose-headings:mb-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-pre:my-2 prose-pre:p-0 prose-pre:bg-transparent">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    const codeString = String(children).replace(/\n$/, "");
                    const isInline = !match && !codeString.includes("\n");

                    if (isInline) {
                      return (
                        <code className="px-1.5 py-0.5 rounded-md bg-muted text-foreground font-mono text-[0.8em] border border-border" {...props}>
                          {children}
                        </code>
                      );
                    }

                    return (
                      <div className="relative my-3 rounded-xl overflow-hidden border border-border/50 bg-[#1e1e2e] dark:bg-[#1e1e2e]">
                        <div className="flex items-center justify-between px-4 py-2 bg-[#2a2a3e] border-b border-white/10">
                          <span className="text-[10px] font-medium text-white/50 font-mono uppercase tracking-wider">
                            {match ? match[1] : "code"}
                          </span>
                          <CopyButton text={codeString} />
                        </div>
                        <SyntaxHighlighter
                          style={oneDark}
                          language={match ? match[1] : "text"}
                          PreTag="div"
                          customStyle={{
                            margin: 0,
                            padding: "1rem",
                            background: "transparent",
                            fontSize: "0.8rem",
                            lineHeight: "1.6",
                          }}
                        >
                          {codeString}
                        </SyntaxHighlighter>
                      </div>
                    );
                  },
                  table({ children }) {
                    return (
                      <div className="overflow-x-auto my-2 rounded-lg border border-border">
                        <table className="w-full text-xs">{children}</table>
                      </div>
                    );
                  },
                  th({ children }) {
                    return <th className="px-3 py-2 text-left font-semibold bg-muted border-b border-border">{children}</th>;
                  },
                  td({ children }) {
                    return <td className="px-3 py-2 border-b border-border/50 last:border-0">{children}</td>;
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        <span className="text-[10px] text-muted-foreground px-1">
          {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>

      {isUser && (
        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0 mt-0.5">
          <span className="text-[10px] font-bold text-primary-foreground">U</span>
        </div>
      )}
    </div>
  );
}

export function TypingIndicator({ model }: { model?: string }) {
  return (
    <div className="flex gap-3 w-full justify-start message-enter">
      <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
        <div className="w-3 h-3 rounded-full bg-primary" />
      </div>
      <div className="flex flex-col gap-1">
        {model && (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md w-fit bg-primary/10 text-primary">
            {model}
          </span>
        )}
        <div className="px-4 py-3.5 rounded-2xl rounded-tl-sm bg-card border border-border flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground typing-dot" />
          <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground typing-dot" />
          <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground typing-dot" />
        </div>
      </div>
    </div>
  );
}
