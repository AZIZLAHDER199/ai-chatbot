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
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  isConfigured: boolean;
  hint?: string;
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
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

const PROVIDER_GROUPS = [
  {
    label: "OpenAI",
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    keys: ["openai"],
  },
  {
    label: "Anthropic",
    color: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
    keys: ["anthropic"],
  },
  {
    label: "Google",
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    keys: ["google"],
  },
  {
    label: "Groq",
    color: "bg-red-500/10 text-red-600 dark:text-red-400",
    keys: ["groq"],
  },
  {
    label: "OpenRouter",
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    keys: ["openrouter"],
  },
  {
    label: "NVIDIA NIM",
    color: "bg-green-500/10 text-green-600 dark:text-green-400",
    keys: ["nvidia"],
  },
  {
    label: "HuggingFace",
    color: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
    keys: ["huggingface"],
  },
];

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
  const [groqKey, setGroqKey] = useState("");
  const [openrouterKey, setOpenrouterKey] = useState("");
  const [nvidiaKey, setNvidiaKey] = useState("");
  const [huggingfaceKey, setHuggingfaceKey] = useState("");
  const [defaultModel, setDefaultModel] = useState("gpt-4o-mini");
  const [defaultProvider, setDefaultProvider] = useState("openai");
  const [language, setLanguage] = useState<"en" | "ar" | "auto">("auto");
  const [saved, setSaved] = useState(false);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const hasPendingKeyChanges =
    !!openaiKey ||
    !!anthropicKey ||
    !!googleKey ||
    !!groqKey ||
    !!openrouterKey ||
    !!nvidiaKey ||
    !!huggingfaceKey;

  useEffect(() => {
    if (settings) {
      setDefaultModel(settings.defaultModel);
      setDefaultProvider(settings.defaultProvider);
      setLanguage(settings.language as "en" | "ar" | "auto");
    }
  }, [settings]);

  const isConfigured = {
    openai: settings?.openaiApiKey === "***configured***",
    anthropic: settings?.anthropicApiKey === "***configured***",
    google: settings?.googleApiKey === "***configured***",
    groq: (settings as any)?.groqApiKey === "***configured***",
    openrouter: (settings as any)?.openrouterApiKey === "***configured***",
    nvidia: (settings as any)?.nvidiaApiKey === "***configured***",
    huggingface: (settings as any)?.huggingfaceApiKey === "***configured***",
  };

  const availableModels = models.filter((m) => m.available);

  const PROVIDER_LABELS: Record<string, string> = {
    openai: "OpenAI",
    anthropic: "Anthropic",
    google: "Google",
    groq: "Groq",
    openrouter: "OpenRouter",
    nvidia: "NVIDIA NIM",
    huggingface: "HuggingFace",
  };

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
    if (groqKey) updates.groqApiKey = groqKey;
    if (openrouterKey) updates.openrouterApiKey = openrouterKey;
    if (nvidiaKey) updates.nvidiaApiKey = nvidiaKey;
    if (huggingfaceKey) updates.huggingfaceApiKey = huggingfaceKey;

    await updateSettings.mutateAsync({ data: updates });
    queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListModelsQueryKey() });

    setOpenaiKey("");
    setAnthropicKey("");
    setGoogleKey("");
    setGroqKey("");
    setOpenrouterKey("");
    setNvidiaKey("");
    setHuggingfaceKey("");
    setSaved(true);
    setSavedKey(null);
    setTimeout(() => setSaved(false), 2500);
    toast({ title: "Settings saved", description: "Your preferences have been updated." });
  };

  const handleSaveKeys = async (key: string) => {
    const updates: Record<string, string> = {};
    if (key === "openai") updates.openaiApiKey = openaiKey;
    if (key === "anthropic") updates.anthropicApiKey = anthropicKey;
    if (key === "google") updates.googleApiKey = googleKey;
    if (key === "groq") updates.groqApiKey = groqKey;
    if (key === "openrouter") updates.openrouterApiKey = openrouterKey;
    if (key === "nvidia") updates.nvidiaApiKey = nvidiaKey;
    if (key === "huggingface") updates.huggingfaceApiKey = huggingfaceKey;

    await updateSettings.mutateAsync({ data: updates });
    queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListModelsQueryKey() });

    if (key === "openai") setOpenaiKey("");
    if (key === "anthropic") setAnthropicKey("");
    if (key === "google") setGoogleKey("");
    if (key === "groq") setGroqKey("");
    if (key === "openrouter") setOpenrouterKey("");
    if (key === "nvidia") setNvidiaKey("");
    if (key === "huggingface") setHuggingfaceKey("");

    setSavedKey(key);
    setTimeout(() => setSavedKey(null), 2500);
    toast({ title: "API key saved", description: "Your API key has been updated." });
  };

  const THEMES = [
    { value: "dark", label: "Dark", icon: <Moon className="w-3.5 h-3.5" /> },
    { value: "light", label: "Light", icon: <Sun className="w-3.5 h-3.5" /> },
    { value: "system", label: "System", icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  const selectedModel = availableModels.find((m) => m.provider === defaultProvider && m.id === defaultModel);

  // Group available models by provider for the dropdown
  const modelsByProvider = availableModels.reduce<Record<string, typeof availableModels>>(
    (acc, m) => {
      if (!acc[m.provider]) acc[m.provider] = [];
      acc[m.provider].push(m);
      return acc;
    },
    {}
  );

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
            Keys are stored securely in the database. Leave a field blank to keep the existing key.
          </p>

          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <ApiKeyInput
                    label="OpenAI"
                    value={openaiKey}
                    onChange={setOpenaiKey}
                    placeholder="sk-..."
                    isConfigured={isConfigured.openai}
                    hint="platform.openai.com/api-keys"
                  />
                </div>
                <Button onClick={() => handleSaveKeys("openai")} disabled={!openaiKey || updateSettings.isPending} size="sm">
                  {savedKey === "openai" ? <Check className="w-4 h-4" /> : "Save"}
                </Button>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <ApiKeyInput
                    label="Anthropic"
                    value={anthropicKey}
                    onChange={setAnthropicKey}
                    placeholder="sk-ant-..."
                    isConfigured={isConfigured.anthropic}
                    hint="console.anthropic.com/settings/keys"
                  />
                </div>
                <Button onClick={() => handleSaveKeys("anthropic")} disabled={!anthropicKey || updateSettings.isPending} size="sm">
                  {savedKey === "anthropic" ? <Check className="w-4 h-4" /> : "Save"}
                </Button>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <ApiKeyInput
                    label="Google AI"
                    value={googleKey}
                    onChange={setGoogleKey}
                    placeholder="AIza..."
                    isConfigured={isConfigured.google}
                    hint="aistudio.google.com/app/apikey"
                  />
                </div>
                <Button onClick={() => handleSaveKeys("google")} disabled={!googleKey || updateSettings.isPending} size="sm">
                  {savedKey === "google" ? <Check className="w-4 h-4" /> : "Save"}
                </Button>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <ApiKeyInput
                    label="Groq"
                    value={groqKey}
                    onChange={setGroqKey}
                    placeholder="gsk_..."
                    isConfigured={isConfigured.groq}
                    hint="console.groq.com/keys — fast hosted open models"
                  />
                </div>
                <Button onClick={() => handleSaveKeys("groq")} disabled={!groqKey || updateSettings.isPending} size="sm">
                  {savedKey === "groq" ? <Check className="w-4 h-4" /> : "Save"}
                </Button>
              </div>
            </div>

            <div className="border-t border-border/50 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-4">
                Additional Providers
              </p>
              <div className="space-y-5">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <ApiKeyInput
                      label="OpenRouter"
                      value={openrouterKey}
                      onChange={setOpenrouterKey}
                      placeholder="sk-or-..."
                      isConfigured={isConfigured.openrouter}
                      hint="openrouter.ai/keys — access 300+ models from one key"
                    />
                  </div>
                  <Button onClick={() => handleSaveKeys("openrouter")} disabled={!openrouterKey || updateSettings.isPending} size="sm">
                    {savedKey === "openrouter" ? <Check className="w-4 h-4" /> : "Save"}
                  </Button>
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <ApiKeyInput
                      label="NVIDIA NIM"
                      value={nvidiaKey}
                      onChange={setNvidiaKey}
                      placeholder="nvapi-..."
                      isConfigured={isConfigured.nvidia}
                      hint="build.nvidia.com — access Nemotron, Llama, Mistral via NVIDIA"
                    />
                  </div>
                  <Button onClick={() => handleSaveKeys("nvidia")} disabled={!nvidiaKey || updateSettings.isPending} size="sm">
                    {savedKey === "nvidia" ? <Check className="w-4 h-4" /> : "Save"}
                  </Button>
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <ApiKeyInput
                      label="HuggingFace"
                      value={huggingfaceKey}
                      onChange={setHuggingfaceKey}
                      placeholder="hf_..."
                      isConfigured={isConfigured.huggingface}
                      hint="huggingface.co/settings/tokens — access open-source models"
                    />
                  </div>
                  <Button onClick={() => handleSaveKeys("huggingface")} disabled={!huggingfaceKey || updateSettings.isPending} size="sm">
                    {savedKey === "huggingface" ? <Check className="w-4 h-4" /> : "Save"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Default Model */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border">
            <Cpu className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Default Model</h2>
          </div>
          {availableModels.length === 0 ? (
            <p className="text-xs text-muted-foreground">Add an API key above to unlock models.</p>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Choose company & model</Label>
              <Select
                value={`${defaultProvider}:${defaultModel}`}
                onValueChange={(val) => {
                  const [prov, ...modelParts] = val.split(":");
                  setDefaultProvider(prov);
                  setDefaultModel(modelParts.join(":"));
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(modelsByProvider).map(([prov, provModels]) => (
                    <div key={prov}>
                      <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {PROVIDER_LABELS[prov] ?? prov}
                      </div>
                      {provModels.map((m) => (
                        <SelectItem key={m.id} value={`${m.provider}:${m.id}`} className="text-sm">
                          <div className="flex flex-col">
                            <span>{m.name}</span>
                            {m.description && (
                              <span className="text-[10px] text-muted-foreground">{m.description}</span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
              {selectedModel && (
                <p className="text-xs text-muted-foreground">
                  {PROVIDER_LABELS[selectedModel.provider] ?? selectedModel.provider} · {selectedModel.description}
                </p>
              )}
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
              Auto-detect switches text direction per message based on content.
            </p>
          </div>
        </section>

        {/* Save */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSave}
            disabled={updateSettings.isPending}
            className={cn("gap-2 min-w-[120px]", !hasPendingKeyChanges && "hidden")}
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
