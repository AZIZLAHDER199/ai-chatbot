import { useListModels } from "@workspace/api-client-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface ModelSelectorProps {
  value: string;
  provider: string;
  onChange: (model: string, provider: string) => void;
  className?: string;
  disabled?: boolean;
}

const PROVIDER_LABELS: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  groq: "Groq",
  openrouter: "OpenRouter",
  nvidia: "NVIDIA NIM",
  huggingface: "HuggingFace",
  ollama: "Local (Ollama)",
};

export function ModelSelector({ value, provider, onChange, className, disabled }: ModelSelectorProps) {
  const { data: models = [] } = useListModels();
  const availableModels = models.filter((m) => m.available);
  const grouped = availableModels.reduce<Record<string, typeof models>>((acc, m) => {
    if (!acc[m.provider]) acc[m.provider] = [];
    acc[m.provider].push(m);
    return acc;
  }, {});

  const hasModels = availableModels.length > 0;
  const displayValue = hasModels ? `${provider}:${value}` : "no-models";

  return (
    <Select
      value={displayValue}
      onValueChange={(val) => {
        if (val === "no-models") return;
        const [prov, ...modelParts] = val.split(":");
        onChange(modelParts.join(":"), prov);
      }}
      disabled={disabled || !hasModels}
    >
      <SelectTrigger
        className={cn(
          "h-7 text-xs font-medium border-none bg-muted/50 hover:bg-muted transition-colors focus:ring-0 focus:ring-offset-0 w-auto min-w-[120px] max-w-[180px] gap-1",
          className
        )}
      >
        <SelectValue placeholder={hasModels ? "Select model" : "Add API key in Settings"} />
      </SelectTrigger>
      <SelectContent>
        {!hasModels && (
          <SelectItem value="no-models" disabled>
            Add an API key in Settings to start chatting
          </SelectItem>
        )}
        {Object.entries(grouped).map(([prov, provModels]) => (
          <SelectGroup key={prov}>
            <SelectLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {PROVIDER_LABELS[prov] ?? prov}
            </SelectLabel>
            {provModels.map((m) => (
              <SelectItem key={m.id} value={`${prov}:${m.id}`} className="text-xs">
                <div className="flex flex-col">
                  <span>{m.name}</span>
                  {m.description && (
                    <span className="text-[10px] text-muted-foreground">{m.description}</span>
                  )}
                </div>
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
