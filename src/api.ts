// MotionText Prompt Forge - API Service
// Calls Gemini and OpenRouter directly from the browser (no backend needed)

export type Provider = "gemini" | "openrouter";

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ApiCallResult {
  success: boolean;
  content?: string;
  error?: string;
}

// ── Gemini ──────────────────────────────────────────────────────────────────

export async function callGemini(
  apiKey: string,
  model: string,
  messages: Message[],
  maxRetries = 3
): Promise<ApiCallResult> {
  // Gemini supports OpenAI-compatible endpoint
  const geminiModel = model.startsWith("gemini") ? model : `gemini-${model}`;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            model: geminiModel,
            messages,
            temperature: 1,
          }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        if (res.status === 429 || res.status === 503) {
          if (attempt < maxRetries - 1) {
            await sleep(1000 * (attempt + 1));
            continue;
          }
          return { success: false, error: `Rate limit (${res.status}). Try again later.` };
        }
        if (res.status === 401 || res.status === 403) {
          return { success: false, error: "Invalid Gemini API key. Check your key and try again." };
        }
        return { success: false, error: `Gemini error ${res.status}: ${text.slice(0, 200)}` };
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) return { success: false, error: "Empty response from Gemini." };
      return { success: true, content };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < maxRetries - 1) continue;
      return { success: false, error: `Network error: ${msg}` };
    }
  }
  return { success: false, error: "All retry attempts failed." };
}

// ── OpenRouter ───────────────────────────────────────────────────────────────

export async function callOpenRouter(
  apiKey: string,
  model: string,
  messages: Message[],
  maxRetries = 3
): Promise<ApiCallResult> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": "https://motiontext-prompt-forge.pages.dev",
          "X-Title": "MotionText Prompt Forge",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 1,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        if (res.status === 429 || res.status === 503) {
          if (attempt < maxRetries - 1) {
            await sleep(1000 * (attempt + 1));
            continue;
          }
          return { success: false, error: `Rate limit (${res.status}). Try again later.` };
        }
        if (res.status === 401 || res.status === 403) {
          return { success: false, error: "Invalid OpenRouter API key. Check your key and try again." };
        }
        return { success: false, error: `OpenRouter error ${res.status}: ${text.slice(0, 200)}` };
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) return { success: false, error: "Empty response from OpenRouter." };
      return { success: true, content };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt < maxRetries - 1) continue;
      return { success: false, error: `Network error: ${msg}` };
    }
  }
  return { success: false, error: "All retry attempts failed." };
}

// ── Unified entry point ──────────────────────────────────────────────────────

export async function callLLM(
  provider: Provider,
  apiKey: string,
  model: string,
  messages: Message[]
): Promise<ApiCallResult> {
  if (provider === "openrouter") {
    return callOpenRouter(apiKey, model, messages);
  }
  return callGemini(apiKey, model, messages);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function parseJsonResponse(raw: string): { parsed: unknown; error?: string } {
  let clean = raw.trim();
  // Strip markdown code fences
  if (clean.includes("```json")) {
    clean = clean.replace(/```json\s*/g, "").replace(/```\s*/g, "");
  } else if (clean.includes("```")) {
    clean = clean.replace(/```\s*/g, "");
  }
  clean = clean.trim();
  try {
    return { parsed: JSON.parse(clean) };
  } catch {
    // Try to find a JSON object within the text
    const start = clean.indexOf("{");
    const end = clean.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return { parsed: JSON.parse(clean.slice(start, end + 1)) };
      } catch {
        // fallthrough
      }
    }
    return { parsed: null, error: "Could not parse JSON from response." };
  }
}
