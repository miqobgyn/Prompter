import { useState, useCallback } from "react";
import {
  Loader2,
  Copy,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Zap,
  ChevronDown,
  ChevronUp,
  Wifi,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { callLLM, parseJsonResponse, type Provider } from "../api";
import { MOTION_TEXT_SYSTEM_PROMPT } from "../prompt";

// ── Constants ────────────────────────────────────────────────────────────────

const MOTION_PRESETS = [
  { value: "kinetic-stomp", label: "Kinetic Stomp", description: "Fast text hits, beat-synced impact, scale punch, sharp cut" },
  { value: "smooth-reveal", label: "Smooth Reveal", description: "Elegant masking, fade, slide, smooth timing" },
  { value: "rgb-glitch", label: "RGB Glitch Impact", description: "Digital distortion, chromatic aberration, scanline, jump cut" },
  { value: "neon-flicker", label: "Neon Flicker", description: "Glowing neon sign, flicker, pulse, luminous edges" },
  { value: "data-counter", label: "Data Counter", description: "Counting number animation, statistics, dashboard, infographic" },
  { value: "split-typography", label: "Split Typography", description: "Text splits, slides apart, then reconnects cleanly" },
  { value: "bounce-pop", label: "Bounce Pop", description: "Playful bounce, overshoot, elastic social media energy" },
  { value: "minimal-luxury", label: "Minimal Luxury Fade", description: "Slow premium fade, cinematic spacing, elegant typography" },
  { value: "liquid-morph", label: "Liquid Morph Text", description: "Organic morphing letters, liquid deformation" },
  { value: "typewriter-pulse", label: "Typewriter Pulse", description: "Character-by-character typing with subtle pulse" },
  { value: "swipe-trail", label: "Swipe Trail", description: "Fast swipe entrance with motion trail and echo" },
  { value: "zoom-burst", label: "Zoom Burst", description: "Rapid zoom-in from distance with impact stop" },
  { value: "elastic-stretch", label: "Elastic Stretch", description: "Stretch and squash text movement with elastic return" },
  { value: "rotation-snap", label: "Rotation Snap", description: "Slight rotation then sharp snap into final position" },
  { value: "parallax-layered", label: "Parallax Layered Text", description: "Multi-layer text depth with different speeds" },
  { value: "shatter-assemble", label: "Shatter Assemble", description: "Letter fragments break apart then assemble into readable text" },
  { value: "wave-flow", label: "Wave Flow", description: "Rhythmic wave-like movement, smooth and flowing" },
  { value: "flash-cut", label: "Flash Cut Typography", description: "Fast cuts, flash frames, high-energy typography" },
  { value: "3d-flip", label: "3D Flip Entrance", description: "Light 3D flip illusion with clean landing" },
  { value: "random-motion", label: "Random Motion Preset", description: "AI selects a suitable motion style" },
];

const COLOR_PRESETS = [
  { value: "black-white-yellow", label: "Black / White / Electric Yellow" },
  { value: "navy-cyan-white", label: "Navy / Cyan / White" },
  { value: "black-neon-green", label: "Black / Neon Green" },
  { value: "white-blue-gray", label: "White / Soft Blue / Gray" },
  { value: "purple-pink-blue", label: "Purple / Pink / Blue" },
  { value: "red-black-white", label: "Red / Black / White" },
  { value: "gold-black-cream", label: "Gold / Black / Cream" },
  { value: "orange-black-white", label: "Orange / Black / White" },
  { value: "teal-white-gray", label: "Teal / White / Dark Gray" },
  { value: "random-color", label: "Random Color Preset" },
];

const BACKGROUND_STYLES = [
  "Solid background",
  "Transparent / alpha style",
  "Gradient background",
  "Abstract animated background",
  "Dark premium background",
  "Clean white background",
  "Futuristic grid background",
  "Minimal geometric background",
  "Soft particle background",
  "Random background",
];

const GEMINI_MODELS = [
  { value: "gemini-2.0-flash", label: "Gemini 2.0 Flash (Fastest)" },
  { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash (Fast)" },
  { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro (Smart)" },
  { value: "gemini-2.0-flash-exp", label: "Gemini 2.0 Flash Exp" },
];

const OPENROUTER_MODELS = [
  { value: "google/gemini-flash-1.5", label: "Gemini 1.5 Flash (via OR)" },
  { value: "google/gemini-pro-1.5", label: "Gemini 1.5 Pro (via OR)" },
  { value: "anthropic/claude-3.5-haiku", label: "Claude 3.5 Haiku (Fast)" },
  { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet (Smart)" },
  { value: "anthropic/claude-3-opus", label: "Claude 3 Opus (Best)" },
  { value: "openai/gpt-4o-mini", label: "GPT-4o Mini (Fast)" },
  { value: "openai/gpt-4o", label: "GPT-4o (Smart)" },
  { value: "meta-llama/llama-3.3-70b-instruct", label: "Llama 3.3 70B" },
  { value: "mistralai/mistral-large", label: "Mistral Large" },
  { value: "custom", label: "Custom Model..." },
];

const RESOLUTION_MAP: Record<string, string[]> = {
  landscape: ["1920x1080", "3840x2160"],
  portrait: ["1080x1920", "2160x3840"],
  square: ["1080x1080", "2160x2160"],
  random: ["Auto Select"],
};

// ── Types ────────────────────────────────────────────────────────────────────

interface FormState {
  motionText: string;
  colorPreset: string;
  motionMode: string;
  primaryMotion: string;
  secondaryMotion: string;
  accentMotion: string;
  videoFormat: string;
  resolution: string;
  backgroundStyle: string;
  duration: string;
  fps: string;
  exportFormat: string;
  batchCount: number;
  creativityLevel: string;
  outputMode: string;
}

interface ApiSettings {
  provider: Provider;
  apiKey: string;
  model: string;
  customModel: string;
  showKey: boolean;
}

// ── Small UI components ──────────────────────────────────────────────────────

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-[var(--color-muted-foreground)] uppercase tracking-wider mb-1">
      {children}
    </label>
  );
}

function Select({
  value,
  onChange,
  children,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-[var(--color-input)] border border-[var(--color-border)] rounded-md px-3 py-2 text-sm text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] cursor-pointer"
    >
      {children}
    </select>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  type = "text",
  id,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  id?: string;
  className?: string;
}) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full bg-[var(--color-input)] border border-[var(--color-border)] rounded-md px-3 py-2 text-sm text-[var(--color-foreground)] placeholder-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] ${className}`}
    />
  );
}

function Textarea({
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full bg-[var(--color-input)] border border-[var(--color-border)] rounded-md px-3 py-2 text-sm text-[var(--color-foreground)] placeholder-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] resize-none"
    />
  );
}

function Btn({
  children,
  onClick,
  disabled,
  variant = "primary",
  size = "md",
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
}) {
  const base = "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants = {
    primary: "bg-[var(--color-accent)] text-[var(--color-accent-foreground)] hover:opacity-90",
    secondary: "bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] border border-[var(--color-border)] hover:bg-[var(--color-muted)]",
    ghost: "bg-transparent text-[var(--color-muted-foreground)] border border-[var(--color-border)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]",
    danger: "bg-transparent text-red-400 border border-red-400/40 hover:bg-red-400/10",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl ${className}`}>
      {children}
    </div>
  );
}

function Collapsible({ trigger, children, defaultOpen = false }: { trigger: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-sm text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors py-2"
      >
        {trigger}
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="px-2 py-0.5 text-xs rounded-full bg-[var(--color-accent)]/20 text-[var(--color-accent)] border border-[var(--color-accent)]/30">
      {children}
    </span>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Home() {
  const [form, setForm] = useState<FormState>({
    motionText: "FUTURE OF HEALTHCARE",
    colorPreset: "black-white-yellow",
    motionMode: "random-mixed",
    primaryMotion: "kinetic-stomp",
    secondaryMotion: "smooth-reveal",
    accentMotion: "neon-flicker",
    videoFormat: "portrait",
    resolution: "1080x1920",
    backgroundStyle: "Abstract animated background",
    duration: "5 seconds",
    fps: "30 fps",
    exportFormat: "MP4",
    batchCount: 3,
    creativityLevel: "Balanced",
    outputMode: "cards",
  });

  const [api, setApi] = useState<ApiSettings>({
    provider: "openrouter",
    apiKey: "",
    model: "google/gemini-flash-1.5",
    customModel: "",
    showKey: false,
  });

  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugRaw, setDebugRaw] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const effectiveModel = api.model === "custom" ? api.customModel : api.model;

  // ── API call helpers ────────────────────────────────────────────────────────

  const buildMessages = useCallback(
    (batchCount: number) => [
      { role: "system" as const, content: MOTION_TEXT_SYSTEM_PROMPT },
      {
        role: "user" as const,
        content: `Generate motion graphic prompts with the following configuration:\n\n${JSON.stringify(
          {
            input_text: form.motionText,
            color_preset: form.colorPreset,
            motion_mode: form.motionMode,
            primary_motion: form.primaryMotion,
            secondary_motion: form.secondaryMotion,
            accent_motion: form.accentMotion,
            video_format: form.videoFormat,
            resolution: form.resolution,
            background_style: form.backgroundStyle,
            duration: form.duration,
            fps: form.fps,
            export_format: form.exportFormat,
            batch_count: batchCount,
            creativity_level: form.creativityLevel,
          },
          null,
          2
        )}`,
      },
    ],
    [form]
  );

  const handleGenerate = async () => {
    if (!form.motionText.trim()) {
      setError("Please enter your motion text first.");
      return;
    }
    if (!api.apiKey.trim()) {
      setError("Please enter your API key in the API Settings section below.");
      return;
    }
    if (api.model === "custom" && !api.customModel.trim()) {
      setError("Please enter a custom model name.");
      return;
    }

    setLoading(true);
    setError(null);
    setDebugRaw(null);

    try {
      const result = await callLLM(api.provider, api.apiKey, effectiveModel, buildMessages(form.batchCount));

      if (!result.success || !result.content) {
        setError(result.error || "No response from API.");
        return;
      }

      const { parsed, error: parseError } = parseJsonResponse(result.content);
      if (parseError || !parsed) {
        setDebugRaw(result.content.slice(0, 2000));
        setError("Failed to parse response as JSON. See debug panel below.");
        return;
      }

      setResults(parsed);
      toast.success(`${(parsed as any).prompts?.length || 0} prompts generated!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error.");
      toast.error("Generation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!api.apiKey.trim()) {
      toast.error("Please enter an API key first.");
      return;
    }
    setTesting(true);
    try {
      const result = await callLLM(api.provider, api.apiKey, effectiveModel, [
        { role: "user", content: 'Reply with exactly this JSON: {"status":"connected"}' },
      ]);
      if (result.success && result.content?.includes("connected")) {
        toast.success(`${api.provider === "openrouter" ? "OpenRouter" : "Gemini"} connected successfully!`);
      } else {
        toast.error(result.error || "Connection test failed.");
      }
    } catch (err) {
      toast.error("Connection test failed.");
    } finally {
      setTesting(false);
    }
  };

  // ── Export / copy handlers ─────────────────────────────────────────────────

  const copyText = (text: string, label = "Copied!") => {
    navigator.clipboard.writeText(text).then(() => toast.success(label));
  };

  const handleCopyAll = () => {
    if (!results) return;
    const text = results.prompts?.map((p: any) => `${p.title}\n${p.main_prompt}`).join("\n\n---\n\n");
    copyText(text, "All prompts copied!");
  };

  const handleExportJSON = () => {
    if (!results) return;
    const blob = new Blob([JSON.stringify(results, null, 2)], { type: "application/json" });
    downloadBlob(blob, "motion-prompts.json");
    toast.success("JSON exported!");
  };

  const handleExportTXT = () => {
    if (!results) return;
    let txt = `MotionText Prompt Forge - Export\nGenerated: ${new Date().toISOString()}\n\n${"=".repeat(80)}\n\n`;
    results.prompts?.forEach((p: any) => {
      txt += `Prompt ${p.number}: ${p.title}\n${"-".repeat(80)}\n`;
      txt += `Main Prompt:\n${p.main_prompt}\n\nNegative Prompt:\n${p.negative_prompt}\n\n`;
      txt += `Keywords: ${p.metadata.keywords.join(", ")}\n\n${"=".repeat(80)}\n\n`;
    });
    downloadBlob(new Blob([txt], { type: "text/plain" }), "motion-prompts.txt");
    toast.success("TXT exported!");
  };

  const handleExportCSV = () => {
    if (!results) return;
    const headers = ["number", "title", "main_prompt", "negative_prompt", "resolution", "duration", "fps", "metadata_title", "metadata_description", "keywords"];
    const rows = results.prompts?.map((p: any) =>
      [
        p.number,
        `"${p.title?.replace(/"/g, '""')}"`,
        `"${p.main_prompt?.replace(/"/g, '""')}"`,
        `"${p.negative_prompt?.replace(/"/g, '""')}"`,
        `"${p.technical_settings?.resolution}"`,
        `"${p.technical_settings?.duration}"`,
        `"${p.technical_settings?.fps}"`,
        `"${p.metadata?.title?.replace(/"/g, '""')}"`,
        `"${p.metadata?.description?.replace(/"/g, '""')}"`,
        `"${p.metadata?.keywords?.join(", ").replace(/"/g, '""')}"`,
      ].join(",")
    );
    const csv = [headers.join(","), ...(rows || [])].join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv" }), "motion-prompts.csv");
    toast.success("CSV exported!");
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRegenerateOne = async (prompt: any) => {
    if (!api.apiKey.trim()) { toast.error("API key required."); return; }
    setLoading(true);
    try {
      const result = await callLLM(api.provider, api.apiKey, effectiveModel, buildMessages(1));
      if (result.success && result.content) {
        const { parsed } = parseJsonResponse(result.content);
        if (parsed && (parsed as any).prompts?.[0]) {
          const newPrompts = [...results.prompts];
          const idx = newPrompts.indexOf(prompt);
          newPrompts[idx] = (parsed as any).prompts[0];
          setResults({ ...results, prompts: newPrompts });
          toast.success("Prompt regenerated!");
        }
      } else {
        toast.error(result.error || "Regeneration failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Derived state ───────────────────────────────────────────────────────────

  const showPresetSelectors = form.motionMode !== "random" && form.motionMode !== "random-mixed";
  const show2nd = form.motionMode === "2-preset" || form.motionMode === "3-preset";
  const show3rd = form.motionMode === "3-preset";
  const resolutionOptions = RESOLUTION_MAP[form.videoFormat] || [];

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)]">
      {/* Header */}
      <header className="border-b border-[var(--color-border)] bg-[var(--color-card)]/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--color-accent)] flex items-center justify-center text-[var(--color-accent-foreground)] font-bold text-sm">
              MT
            </div>
            <div>
              <h1 className="font-bold text-sm leading-none">MotionText Prompt Forge</h1>
              <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">AI Motion Graphic Prompt Generator</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
            <span className="hidden sm:inline">OpenRouter · Gemini</span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Left Panel: Controls ── */}
          <div className="lg:col-span-1">
            <Card className="p-5 space-y-5">
              <div>
                <h2 className="font-semibold text-sm mb-4 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[var(--color-accent)]" />
                  Configuration
                </h2>

                {/* Motion Text Input */}
                <div className="mb-4">
                  <Label htmlFor="motionText">Motion Text</Label>
                  <Input
                    id="motionText"
                    value={form.motionText}
                    onChange={(v) => setForm({ ...form, motionText: v })}
                    placeholder="e.g. FUTURE OF HEALTHCARE"
                  />
                  <p className="text-xs text-[var(--color-muted-foreground)] mt-1">{form.motionText.length}/200 characters</p>
                </div>

                {/* Color Preset */}
                <div className="mb-4">
                  <Label>Color Preset</Label>
                  <Select value={form.colorPreset} onChange={(v) => setForm({ ...form, colorPreset: v })}>
                    {COLOR_PRESETS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </Select>
                </div>

                {/* Motion Mode */}
                <div className="mb-4">
                  <Label>Motion Mode</Label>
                  <Select value={form.motionMode} onChange={(v) => setForm({ ...form, motionMode: v })}>
                    <option value="random">Random Preset</option>
                    <option value="random-mixed">Random Mixed Preset</option>
                    <option value="1-preset">Single Preset</option>
                    <option value="2-preset">2-Preset Combination</option>
                    <option value="3-preset">3-Preset Combination</option>
                  </Select>
                </div>

                {/* Motion Preset Selectors */}
                {showPresetSelectors && (
                  <div className="space-y-3 mb-4">
                    <div>
                      <Label>Primary Motion</Label>
                      <Select value={form.primaryMotion} onChange={(v) => setForm({ ...form, primaryMotion: v })}>
                        {MOTION_PRESETS.map((p) => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </Select>
                    </div>
                    {show2nd && (
                      <div>
                        <Label>Secondary Motion</Label>
                        <Select value={form.secondaryMotion} onChange={(v) => setForm({ ...form, secondaryMotion: v })}>
                          {MOTION_PRESETS.map((p) => (
                            <option key={p.value} value={p.value}>{p.label}</option>
                          ))}
                        </Select>
                      </div>
                    )}
                    {show3rd && (
                      <div>
                        <Label>Accent Motion</Label>
                        <Select value={form.accentMotion} onChange={(v) => setForm({ ...form, accentMotion: v })}>
                          {MOTION_PRESETS.map((p) => (
                            <option key={p.value} value={p.value}>{p.label}</option>
                          ))}
                        </Select>
                      </div>
                    )}
                  </div>
                )}

                {/* Video Format */}
                <div className="mb-4">
                  <Label>Video Format</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "portrait", label: "Portrait 9:16" },
                      { value: "landscape", label: "Landscape 16:9" },
                      { value: "square", label: "Square 1:1" },
                      { value: "random", label: "Random" },
                    ].map((f) => (
                      <button
                        key={f.value}
                        onClick={() => setForm({ ...form, videoFormat: f.value, resolution: (RESOLUTION_MAP[f.value] || [])[0] || "" })}
                        className={`px-3 py-1.5 text-xs rounded-md border transition-all ${
                          form.videoFormat === f.value
                            ? "border-[var(--color-accent)] bg-[var(--color-accent)]/20 text-[var(--color-accent)]"
                            : "border-[var(--color-border)] text-[var(--color-muted-foreground)] hover:border-[var(--color-accent)]/50"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resolution */}
                <div className="mb-4">
                  <Label>Resolution</Label>
                  <Select value={form.resolution} onChange={(v) => setForm({ ...form, resolution: v })}>
                    {resolutionOptions.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </Select>
                </div>

                {/* Background Style */}
                <div className="mb-4">
                  <Label>Background Style</Label>
                  <Select value={form.backgroundStyle} onChange={(v) => setForm({ ...form, backgroundStyle: v })}>
                    {BACKGROUND_STYLES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </Select>
                </div>

                {/* Duration & FPS */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div>
                    <Label>Duration</Label>
                    <Select value={form.duration} onChange={(v) => setForm({ ...form, duration: v })}>
                      {["3 seconds", "5 seconds", "10 seconds", "15 seconds", "Random"].map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>FPS</Label>
                    <Select value={form.fps} onChange={(v) => setForm({ ...form, fps: v })}>
                      {["24 fps", "25 fps", "30 fps", "60 fps"].map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </Select>
                  </div>
                </div>

                {/* Export Format */}
                <div className="mb-4">
                  <Label>Export Format</Label>
                  <Select value={form.exportFormat} onChange={(v) => setForm({ ...form, exportFormat: v })}>
                    {["MP4", "MOV Alpha", "GIF Preview", "PNG Sequence", "Random"].map((e) => (
                      <option key={e} value={e}>{e}</option>
                    ))}
                  </Select>
                </div>

                {/* Batch Count */}
                <div className="mb-4">
                  <Label>Batch Count: {form.batchCount}</Label>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    step={1}
                    value={form.batchCount}
                    onChange={(e) => setForm({ ...form, batchCount: Number(e.target.value) })}
                    className="w-full accent-[var(--color-accent)]"
                  />
                  <div className="flex justify-between text-xs text-[var(--color-muted-foreground)] mt-1">
                    <span>1</span>
                    <span>20</span>
                  </div>
                  {form.batchCount > 10 && (
                    <p className="text-xs text-[var(--color-accent)] mt-1">⚠️ Large batch consumes more API quota</p>
                  )}
                </div>

                {/* Creativity Level */}
                <div className="mb-5">
                  <Label>Creativity Level</Label>
                  <Select value={form.creativityLevel} onChange={(v) => setForm({ ...form, creativityLevel: v })}>
                    {["Conservative", "Balanced", "Creative", "Highly Experimental"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </div>

                {/* API Settings */}
                <div className="border-t border-[var(--color-border)] pt-4">
                  <Collapsible trigger={<span className="flex items-center gap-2 text-[var(--color-accent)] font-medium text-sm"><Settings className="w-4 h-4" /> API Settings</span>}>
                    <div className="space-y-4 mt-3">

                      {/* Provider */}
                      <div>
                        <Label>Provider</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {(["openrouter", "gemini"] as Provider[]).map((p) => (
                            <button
                              key={p}
                              onClick={() => setApi({ ...api, provider: p, model: p === "openrouter" ? "google/gemini-flash-1.5" : "gemini-2.0-flash" })}
                              className={`py-2 text-xs rounded-md border transition-all ${
                                api.provider === p
                                  ? "border-[var(--color-accent)] bg-[var(--color-accent)]/20 text-[var(--color-accent)]"
                                  : "border-[var(--color-border)] text-[var(--color-muted-foreground)] hover:border-[var(--color-accent)]/50"
                              }`}
                            >
                              {p === "openrouter" ? "OpenRouter" : "Google Gemini"}
                            </button>
                          ))}
                        </div>
                        <p className="text-xs text-[var(--color-muted-foreground)] mt-1">
                          {api.provider === "openrouter"
                            ? "OpenRouter: one key, 100+ models. Recommended."
                            : "Gemini: direct Google API access."}
                        </p>
                      </div>

                      {/* API Key */}
                      <div>
                        <Label>
                          {api.provider === "openrouter" ? "OpenRouter" : "Gemini"} API Key
                        </Label>
                        <div className="flex gap-2">
                          <input
                            type={api.showKey ? "text" : "password"}
                            value={api.apiKey}
                            onChange={(e) => setApi({ ...api, apiKey: e.target.value })}
                            placeholder={api.provider === "openrouter" ? "sk-or-..." : "AIza..."}
                            className="flex-1 bg-[var(--color-input)] border border-[var(--color-border)] rounded-md px-3 py-2 text-sm text-[var(--color-foreground)] placeholder-[var(--color-muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
                          />
                          <button
                            onClick={() => setApi({ ...api, showKey: !api.showKey })}
                            className="px-3 py-2 bg-[var(--color-input)] border border-[var(--color-border)] rounded-md text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
                          >
                            {api.showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <p className="text-xs text-[var(--color-muted-foreground)] mt-1">
                          {api.provider === "openrouter"
                            ? <>Get your key at <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="text-[var(--color-accent)] underline">openrouter.ai/keys</a></>
                            : <>Get your key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-[var(--color-accent)] underline">aistudio.google.com</a></>}
                        </p>
                      </div>

                      {/* Model */}
                      <div>
                        <Label>Model</Label>
                        <Select value={api.model} onChange={(v) => setApi({ ...api, model: v })}>
                          {(api.provider === "openrouter" ? OPENROUTER_MODELS : GEMINI_MODELS).map((m) => (
                            <option key={m.value} value={m.value}>{m.label}</option>
                          ))}
                        </Select>
                        {api.model === "custom" && (
                          <div className="mt-2">
                            <Input
                              value={api.customModel}
                              onChange={(v) => setApi({ ...api, customModel: v })}
                              placeholder={api.provider === "openrouter" ? "e.g. anthropic/claude-3-haiku" : "e.g. gemini-pro"}
                            />
                          </div>
                        )}
                      </div>

                      {/* Test Connection */}
                      <Btn variant="ghost" onClick={handleTestConnection} disabled={testing} className="w-full">
                        {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
                        Test Connection
                      </Btn>
                    </div>
                  </Collapsible>
                </div>
              </div>

              {/* Generate Button */}
              <Btn variant="primary" onClick={handleGenerate} disabled={loading} className="w-full py-3 text-base font-bold">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                {loading ? "Generating prompts..." : "Generate Motion Prompts"}
              </Btn>
            </Card>
          </div>

          {/* ── Right Panel: Output ── */}
          <div className="lg:col-span-2 space-y-4">

            {/* Error */}
            {error && (
              <Card className="p-4 border-red-500/30 bg-red-500/5">
                <p className="text-sm text-red-400">{error}</p>
                {debugRaw && (
                  <details className="mt-3">
                    <summary className="text-xs text-[var(--color-muted-foreground)] cursor-pointer">Show raw response</summary>
                    <pre className="mt-2 text-xs bg-[var(--color-input)] p-3 rounded overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap">
                      {debugRaw}
                    </pre>
                  </details>
                )}
              </Card>
            )}

            {/* Empty state */}
            {!results && !loading && !error && (
              <Card className="p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[var(--color-accent)]/10 flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-8 h-8 text-[var(--color-accent)]" />
                </div>
                <h3 className="font-semibold mb-2">Ready to forge prompts</h3>
                <p className="text-sm text-[var(--color-muted-foreground)]">
                  Enter your motion text, configure settings, add your API key, then click Generate.
                </p>
              </Card>
            )}

            {/* Loading */}
            {loading && (
              <Card className="p-12 text-center">
                <Loader2 className="w-10 h-10 animate-spin text-[var(--color-accent)] mx-auto mb-4" />
                <p className="text-sm text-[var(--color-muted-foreground)]">Generating cinematic motion graphic prompts…</p>
              </Card>
            )}

            {/* Results */}
            {results && (
              <div className="space-y-4">
                {/* Toolbar */}
                <div className="flex flex-wrap gap-2 items-center">
                  <div className="text-sm text-[var(--color-muted-foreground)] mr-2">
                    {results.prompts?.length} prompts generated
                  </div>
                  <Btn variant="ghost" size="sm" onClick={handleCopyAll}><Copy className="w-3.5 h-3.5" /> Copy All</Btn>
                  <Btn variant="ghost" size="sm" onClick={handleExportJSON}><Download className="w-3.5 h-3.5" /> JSON</Btn>
                  <Btn variant="ghost" size="sm" onClick={handleExportTXT}><Download className="w-3.5 h-3.5" /> TXT</Btn>
                  <Btn variant="ghost" size="sm" onClick={handleExportCSV}><Download className="w-3.5 h-3.5" /> CSV</Btn>
                  <Btn variant="danger" size="sm" onClick={() => { setResults(null); setError(null); }}>
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </Btn>
                </div>

                {/* View Tabs */}
                <div className="flex gap-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-1">
                  {["cards", "json", "markdown"].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setForm({ ...form, outputMode: mode })}
                      className={`flex-1 py-1.5 text-xs rounded-md transition-all capitalize ${
                        form.outputMode === mode
                          ? "bg-[var(--color-accent)] text-[var(--color-accent-foreground)] font-semibold"
                          : "text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                {/* Cards View */}
                {form.outputMode === "cards" && (
                  <div className="space-y-4">
                    {results.prompts?.map((prompt: any, i: number) => (
                      <Card key={i} className="p-5">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="font-bold text-sm">{prompt.title}</h3>
                            <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">Prompt #{prompt.number}</p>
                          </div>
                          <Badge>{prompt.motion?.mode}</Badge>
                        </div>

                        {/* Motion info */}
                        <div className="mb-4 space-y-1">
                          <p className="text-xs font-semibold text-[var(--color-accent)] uppercase tracking-wider">Motion</p>
                          {prompt.motion?.primary_motion && <p className="text-xs"><span className="text-[var(--color-muted-foreground)]">Primary:</span> {prompt.motion.primary_motion}</p>}
                          {prompt.motion?.secondary_motion && <p className="text-xs"><span className="text-[var(--color-muted-foreground)]">Secondary:</span> {prompt.motion.secondary_motion}</p>}
                          {prompt.motion?.accent_motion && <p className="text-xs"><span className="text-[var(--color-muted-foreground)]">Accent:</span> {prompt.motion.accent_motion}</p>}
                          <p className="text-xs italic text-[var(--color-muted-foreground)]">{prompt.motion?.motion_description}</p>
                        </div>

                        {/* Main Prompt */}
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-semibold text-[var(--color-accent)] uppercase tracking-wider">Main Prompt</p>
                            <Btn variant="ghost" size="sm" onClick={() => copyText(prompt.main_prompt, "Main prompt copied!")}>
                              <Copy className="w-3 h-3" /> Copy
                            </Btn>
                          </div>
                          <div className="bg-[var(--color-input)] rounded-lg p-3 text-xs leading-relaxed max-h-32 overflow-y-auto border border-[var(--color-border)]">
                            {prompt.main_prompt}
                          </div>
                        </div>

                        {/* Negative Prompt */}
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-semibold text-[var(--color-accent)] uppercase tracking-wider">Negative Prompt</p>
                            <Btn variant="ghost" size="sm" onClick={() => copyText(prompt.negative_prompt, "Negative prompt copied!")}>
                              <Copy className="w-3 h-3" /> Copy
                            </Btn>
                          </div>
                          <div className="bg-[var(--color-input)] rounded-lg p-3 text-xs border border-[var(--color-border)]">
                            {prompt.negative_prompt}
                          </div>
                        </div>

                        {/* Technical */}
                        <div className="mb-4">
                          <p className="text-xs font-semibold text-[var(--color-accent)] uppercase tracking-wider mb-1">Technical</p>
                          <p className="text-xs text-[var(--color-muted-foreground)]">
                            {[prompt.technical_settings?.aspect_ratio, prompt.technical_settings?.resolution, prompt.technical_settings?.duration, prompt.technical_settings?.fps, prompt.technical_settings?.export_format].filter(Boolean).join(" · ")}
                          </p>
                        </div>

                        {/* Metadata */}
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-semibold text-[var(--color-accent)] uppercase tracking-wider">Metadata</p>
                            <Btn variant="ghost" size="sm" onClick={() => copyText(`Title: ${prompt.metadata?.title}\nDescription: ${prompt.metadata?.description}\nKeywords: ${prompt.metadata?.keywords?.join(", ")}`, "Metadata copied!")}>
                              <Copy className="w-3 h-3" /> Copy
                            </Btn>
                          </div>
                          <p className="text-xs mb-1"><span className="text-[var(--color-muted-foreground)]">Title:</span> {prompt.metadata?.title}</p>
                          <p className="text-xs mb-1"><span className="text-[var(--color-muted-foreground)]">Description:</span> {prompt.metadata?.description}</p>
                          <p className="text-xs text-[var(--color-muted-foreground)]">
                            {prompt.metadata?.keywords?.join(", ")}
                          </p>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 pt-3 border-t border-[var(--color-border)]">
                          <Btn
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const full = `Title: ${prompt.title}\nMotion: ${prompt.motion?.mode}\nPrimary: ${prompt.motion?.primary_motion}\n\nMain Prompt:\n${prompt.main_prompt}\n\nNegative Prompt:\n${prompt.negative_prompt}\n\nKeywords: ${prompt.metadata?.keywords?.join(", ")}`;
                              copyText(full, "Full card copied!");
                            }}
                          >
                            <Copy className="w-3.5 h-3.5" /> Full Card
                          </Btn>
                          <Btn variant="ghost" size="sm" onClick={() => handleRegenerateOne(prompt)} disabled={loading}>
                            <Zap className="w-3.5 h-3.5" /> Regenerate
                          </Btn>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}

                {/* JSON View */}
                {form.outputMode === "json" && (
                  <Card className="p-4">
                    <div className="flex justify-end mb-2">
                      <Btn variant="ghost" size="sm" onClick={() => copyText(JSON.stringify(results, null, 2), "JSON copied!")}>
                        <Copy className="w-3.5 h-3.5" /> Copy JSON
                      </Btn>
                    </div>
                    <pre className="text-xs overflow-x-auto max-h-[600px] overflow-y-auto bg-[var(--color-input)] p-3 rounded border border-[var(--color-border)] whitespace-pre-wrap">
                      {JSON.stringify(results, null, 2)}
                    </pre>
                  </Card>
                )}

                {/* Markdown View */}
                {form.outputMode === "markdown" && (
                  <Card className="p-4">
                    <div className="flex justify-end mb-2">
                      <Btn
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const md = results.prompts?.map((p: any) =>
                            `## ${p.title}\n\n**Main Prompt:**\n${p.main_prompt}\n\n**Negative Prompt:**\n${p.negative_prompt}\n\n**Keywords:** ${p.metadata?.keywords?.join(", ")}\n\n---`
                          ).join("\n\n");
                          copyText(md, "Markdown copied!");
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy Markdown
                      </Btn>
                    </div>
                    <div className="text-xs space-y-6 max-h-[600px] overflow-y-auto">
                      {results.prompts?.map((p: any, i: number) => (
                        <div key={i} className="border-b border-[var(--color-border)] pb-4">
                          <h3 className="font-bold text-[var(--color-accent)] mb-2">## {p.title}</h3>
                          <p className="font-semibold mb-1">Main Prompt:</p>
                          <p className="text-[var(--color-muted-foreground)] mb-2 whitespace-pre-wrap">{p.main_prompt}</p>
                          <p className="font-semibold mb-1">Negative Prompt:</p>
                          <p className="text-[var(--color-muted-foreground)]">{p.negative_prompt}</p>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] mt-12 py-4 text-center text-xs text-[var(--color-muted-foreground)]">
        MotionText Prompt Forge · Your API key stays in your browser · Never stored on any server
      </footer>
    </div>
  );
}
