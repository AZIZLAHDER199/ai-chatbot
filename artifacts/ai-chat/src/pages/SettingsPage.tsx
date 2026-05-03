import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetSettings,
  useUpdateSettings,
  useListModels,
  getGetSettingsQueryKey,
  getListModelsQueryKey,
} from "@workspace/api-client-react";
import { useTheme } from "next-themes";
import { ArrowLeft, Eye, EyeOff, Save, Check, Key, Cpu, Globe, Moon, Sun, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

function ApiKeyInput({
  label,
  value,
  onChange,
  placeholder,
  isConfigured,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  isConfigured: boolean;
}) {
  const [show, setShow] = useState(false);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Label className="text-sm font-medium">{label}</Label>
        {isConfigured && (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
            <Check className="w-2.5 h-2.5" /> Configured
          </span>
        )}
      </div>
      <div className="relative">
        <Input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isConfigured ? "••••••••••••••••••••••• (configured)" : placeholder}
          className="pr-10 font-mono text-sm"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const { data: settings } = useGetSettings();
  const { data: models = [] } = useListModels();
  const updateSettings = useUpdateSettings();

  const [openaiKey, setOpenaiKey] = useState("");
  const [anthropicKey, setAnthropicKey] = useState("");
  const [googleKey, setGoogleKey] = useState("");
  const [defaultModel, setDefaultModel] = useState("gpt-4o-mini");
  const [defaultProvider, setDefaultProvider] = useState("openai");
  const [language, setLanguage] = useState<"en" | "ar" | "auto">("auto");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setDefaultModel(settings.defaultModel);
      setDefaultProvider(settings.defaultProvider);
      setLanguage(settings.language as "en" | "ar" | "auto");
    }
  }, [settings]);

  const isOpenAIConfigured = settings?.openaiApiKey === "***configured***";
  const isAnthropicConfigured = settings?.anthropicApiKey === "***configured***";
  const isGoogleConfigured = settings?.googleApiKey === "***configured***";

  const availableModels = models.filter((m) => m.available);

  const handleSave = async () => {
    const updates: Record<string, string> = {
      defaultModel,
      defaultProvider,
      theme: theme ?? "dark",
      language,
    };
    if (openaiKey) updates.openaiApiKey = openaiKey;
    if (anthropicKey) updates.anthropicApiKey = anthropicKey;
    if (googleKey) updates.googleApiKey = googleKey;

    await updateSettings.mutateAsync({ data: updates });
    queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListModelsQueryKey() });

    setOpenaiKey("");
    setAnthropicKey("");
    setGoogleKey("");
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    toast({ title: "Settings saved", description: "Your preferences have been updated." });
  };

  const THEMES = [
    { value: "dark", label: "Dark", icon: <Moon className="w-3.5 h-3.5" /> },
    { value: "light", label: "Light", icon: <Sun className="w-3.5 h-3.5" /> },
    { value: "system", label: "System", icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            onClick={() => navigate("/")}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Settings</h1>
            <p className="text-xs text-muted-foreground">Configure your AI workspace</p>
          </div>
        </div>

        {/* API Keys */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Key className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">API Keys</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Your API keys are stored securely and never shared. Leave blank to keep the existing key.
          </p>
          <div className="space-y-4">
            <ApiKeyInput
              label="OpenAI API Key"
              value={openaiKey}
              onChange={setOpenaiKey}
              placeholder="sk-..."
              isConfigured={isOpenAIConfigured}
            />
            <ApiKeyInput
              label="Anthropic API Key"
              value={anthropicKey}
              onChange={setAnthropicKey}
              placeholder="sk-ant-..."
              isConfigured={isAnthropicConfigured}
            />
            <ApiKeyInput
              label="Google AI API Key"
              value={googleKey}
              onChange={setGoogleKey}
              placeholder="AIza..."
              isConfigured={isGoogleConfigured}
            />
          </div>
        </section>

        {/* Default Model */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Cpu className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Default Model</h2>
          </div>
          {availableModels.length === 0 && (
            <p className="text-xs text-muted-foreground">Add an API key above to unlock models.</p>
          )}
          {availableModels.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Model</Label>
              <Select
                value={`${defaultProvider}:${defaultModel}`}
                onValueChange={(val) => {
                  const [prov, ...modelParts] = val.split(":");
                  setDefaultProvider(prov);
                  setDefaultModel(modelParts.join(":"));
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableModels.map((m) => (
                    <SelectItem key={m.id} value={`${m.provider}:${m.id}`} className="text-sm">
                      <div className="flex items-center gap-2">
                        <span>{m.name}</span>
                        <span className="text-[10px] text-muted-foreground capitalize">{m.provider}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </section>

        {/* Appearance */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Globe className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Appearance & Language</h2>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Theme</Label>
            <div className="flex gap-2">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTheme(t.value)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors",
                    theme === t.value
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-foreground hover:bg-accent hover:border-accent"
                  )}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Language</Label>
            <Select value={language} onValueChange={(v) => setLanguage(v as "en" | "ar" | "auto")}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto-detect</SelectItem>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ar">العربية (Arabic)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Auto-detect automatically switches text direction based on content.
            </p>
          </div>
        </section>

        {/* Save */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSave}
            disabled={updateSettings.isPending}
            className="gap-2 min-w-[120px]"
          >
            {saved ? (
              <>
                <Check className="w-4 h-4" />
                Saved
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
