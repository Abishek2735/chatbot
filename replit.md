# EduSense

A real-time multilingual lecture assistant built with React, TypeScript, and Vite.

## Project Overview

EduSense provides live speech-to-text transcription, multi-language translation (9 languages including Tamil, Hindi, English), AI-powered summarization, and interactive quiz generation. It includes dashboards for both teachers (analytics, engagement metrics, confusion alerts) and students (language preferences, feedback).

## Tech Stack

- **Framework**: React 18.3 with TypeScript
- **Build Tool**: Vite 6.3.5
- **Package Manager**: pnpm
- **CSS**: Tailwind CSS v4
- **UI Libraries**: Radix UI, MUI, Lucide React, Sonner (notifications)
- **State Management**: React `useState` / `useEffect`
- **Charts**: Recharts

## Project Structure

```
src/
  app/
    components/    # UI components (includes ui/ for shadcn-style components)
    config/        # API configuration (apiConfig.ts)
    services/      # STT, translation, summarization, WebSocket services
    App.tsx        # Main app component and state orchestrator
  styles/          # tailwind.css, theme.css, fonts.css
  main.tsx         # Entry point
index.html
vite.config.ts
```

## Development

```bash
pnpm install
pnpm run dev       # Starts at http://localhost:5000
pnpm run build     # Builds to dist/
```

## Replit Configuration

- Frontend runs on port **5000** (webview)
- Vite is configured with `host: '0.0.0.0'` and `allowedHosts: true` to work behind Replit's proxy
- Deployment: **static** — `pnpm run build` → serves `dist/`

## Key Notes

- `pnpm.onlyBuiltDependencies` is set in `package.json` to allow `@tailwindcss/oxide` and `esbuild` to run their install scripts
- The app is a pure frontend SPA — all backend integrations (STT, translation, AI) are expected to be wired via the services layer in `src/app/services/`
