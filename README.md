# MotionText Prompt Forge v2

AI-powered motion graphic prompt generator. Supports **Google Gemini** and **OpenRouter** (100+ models including Claude, GPT-4, Llama, Mistral).

**No backend required** — all API calls are made directly from your browser. Your API key is never sent to any server other than the AI provider you choose.

## Features

- Generate 1–20 motion graphic prompts per batch
- 20 motion presets (Kinetic Stomp, RGB Glitch, Neon Flicker, etc.)
- 10 color presets + Random
- Portrait / Landscape / Square formats
- Export as JSON, TXT, or CSV
- Regenerate individual prompts
- Dark cyber UI

## Quick Start (Local)

```bash
npm install
npm run dev
```

Open http://localhost:5173 and add your API key in "API Settings".

## Deploy to Vercel (Free)

1. Push this folder to a GitHub repo
2. Go to [vercel.com](https://vercel.com) → "Add New Project" → import your repo
3. Settings are auto-detected. Click **Deploy**
4. Done! Visit your `*.vercel.app` URL

## Deploy to Cloudflare Pages (Free)

1. Push to GitHub
2. Go to [pages.cloudflare.com](https://pages.cloudflare.com) → "Create application" → Connect to Git
3. Build settings:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
4. Click **Save and Deploy**
5. Done! Visit your `*.pages.dev` URL

## Getting API Keys

### OpenRouter (Recommended)
1. Go to [openrouter.ai/keys](https://openrouter.ai/keys)
2. Create account → Generate key
3. Works with Gemini, Claude, GPT-4, Llama, Mistral, and 100+ more models

### Google Gemini (Direct)
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Click "Create API Key"
3. Has a generous free tier

## Build Output

```
dist/
  index.html         ~0.6 KB
  assets/
    *.css            ~20 KB (gzipped: ~4.6 KB)
    *.js             ~271 KB (gzipped: ~81 KB)
```

## Tech Stack

- React 19 + TypeScript
- Vite 6 + Tailwind CSS v4
- Sonner (toast notifications)
- No backend, no database, no auth required
