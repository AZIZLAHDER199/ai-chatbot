import { useState, useRef, useEffect, KeyboardEvent, ChangeEvent } from "react";
import { SendHorizonal, ImagePlus, X } from "lucide-react";
import { cn, detectTextDirection } from "@/lib/utils";
import { ModelSelector } from "./ModelSelector";
import { Button } from "@/components/ui/button";

interface ChatInputProps {
  onSend: (content: string, model: string, provider: string, image?: string | null) => void;
  disabled?: boolean;
  model: string;
  provider: string;
  onModelChange: (model: string, provider: string) => void;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled, model, provider, onModelChange, placeholder }: ChatInputProps) {
  const [value, setValue] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dir = detectTextDirection(value);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 200) + "px";
  }, [value]);

  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeydown as any);
    return () => window.removeEventListener("keydown", handleKeydown as any);
  }, []);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed && !image || disabled) return;
    onSend(trimmed, model, provider, image);
    setValue("");
    setImage(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border border-border rounded-2xl bg-card shadow-sm overflow-hidden transition-shadow focus-within:shadow-md focus-within:border-primary/50">
      {image && (
        <div className="px-3 pt-3">
          <div className="relative inline-flex">
            <img src={image} alt="Attachment preview" className="max-h-32 rounded-xl border border-border object-cover" />
            <button
              type="button"
              onClick={() => setImage(null)}
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-background border border-border flex items-center justify-center"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        dir={dir}
        placeholder={placeholder ?? "Message... (Enter to send, Shift+Enter for newline)"}
        disabled={disabled}
        rows={1}
        className={cn(
          "w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-foreground placeholder:text-muted-foreground outline-none leading-relaxed",
          dir === "rtl" && "font-[Noto_Sans_Arabic,system-ui,sans-serif] text-right",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        style={{ maxHeight: "200px", overflowY: "auto" }}
      />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
      <div className="flex items-center justify-between px-3 pb-3 gap-2">
        <div className="flex items-center gap-2">
          <ModelSelector value={model} provider={provider} onChange={onModelChange} disabled={disabled} />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 rounded-lg"
            onClick={() => fileRef.current?.click()}
            disabled={disabled}
            title="Attach image"
          >
            <ImagePlus className="w-3.5 h-3.5" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground hidden sm:block">
            {value.length > 0 ? `${value.length} chars` : image ? "1 image attached" : "⌘K to focus"}
          </span>
          <Button
            onClick={handleSend}
            disabled={(!value.trim() && !image) || disabled}
            size="sm"
            className="h-7 w-7 p-0 rounded-lg"
          >
            <SendHorizonal className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
