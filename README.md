# 📊 DSM — Development Status Monitor

A modern, real-time dashboard designed to track GitHub repository activity, build statuses, and commit history through a sleek, unified interface.

---

## Overview

**DSM (Development Status Monitor)** is a web-based dashboard built with **React**, **Vite**, and **TypeScript**. It integrates with the **GitHub REST API** to provide a high-level view of a repository’s health and recent activity.

The app focuses on a clean “status at a glance” experience, combining:
- a live commit/activity feed,
- build/deployment status indicators,
- and a lightweight configuration flow (owner/repo/token) so you can point DSM at the repository you care about.

> Note: The repository is currently private (`Melvin-1117/DSM`). This README is written based on the files and configuration present on the `main` branch.

---

## Key Features

### 🎯 Project Monitoring
- **Live Commit Feed**  
  View recent commits with message, author, and timestamp.
- **Build Status Cards**  
  Quick visual indicators for current build/deploy health.
- **GitHub Repository Integration**  
  Connect to a repository using a **Personal Access Token (PAT)**.

### 🛠️ Configuration & Customization
- **Dynamic Config Modal**  
  Update repository owner/name/token without changing source code.
- **State Persistence**  
  Configuration is managed through custom hooks for a smoother UX.

### 🎨 User Experience
- **shadcn/ui + Radix UI primitives**  
  Accessible UI components (dialogs, accordions, tooltips, cards, etc.).
- **Responsive layout**  
  Tailwind CSS + a mobile helper hook for good behavior on small screens.
- **Toasts + loading skeletons**  
  Better feedback and perceived performance while fetching data.

---

## Tech Stack

**Core**
- **React 18** (TypeScript)
- **Vite** (build + dev server)

**UI / Styling**
- **Tailwind CSS**
- **tailwindcss-animate**
- **Radix UI** primitives (via **shadcn/ui** patterns)
- Utility helpers: `clsx`, `tailwind-merge`, `class-variance-authority`
- Icons: `lucide-react`
- Fonts: `@fontsource/inter`, `@fontsource/jetbrains-mono`

**Data / State**
- **@tanstack/react-query** (server state / caching)
- Forms & validation: `react-hook-form`, `zod`, `@hookform/resolvers`
- Dates: `date-fns`

**Routing**
- `react-router-dom`

**Charts / Analytics**
- `recharts` (present in dependencies)

**Testing**
- `vitest`
- `@testing-library/react`
- `@testing-library/jest-dom`
- `jsdom`

**Tooling**
- ESLint (`eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

---

## Installation

### Prerequisites
- **Node.js v18+**
- A package manager: **npm** (works) or **Bun** (repo includes `bun.lockb`)

### Clone
```bash
git clone https://github.com/Melvin-1117/DSM.git
cd DSM
```

### Install dependencies
Using npm:
```bash
npm install
```

Using Bun:
```bash
bun install
```

### Run the dev server
```bash
npm run dev
```

### Build for production
```bash
npm run build
```

### Preview the production build locally
```bash
npm run preview
```

### Run tests
```bash
npm run test
```

---

## Project Structure

High-level structure (from the repository root):

```text
.
├─ frontend/              # Additional frontend directory (contains frontend/src)
├─ public/                # Static assets served by Vite
├─ src/                   # Main application source
├─ index.html             # Vite HTML entry
├─ package.json           # Scripts + dependencies
├─ bun.lockb              # Bun lockfile
├─ package-lock.json      # npm lockfile
├─ vite.config.ts         # Vite configuration
├─ vitest.config.ts       # Vitest configuration
├─ tailwind.config.ts     # Tailwind configuration
├─ postcss.config.js      # PostCSS configuration
├─ eslint.config.js       # ESLint configuration
├─ tsconfig*.json         # TypeScript configs (app/node/base)
└─ components.json        # shadcn/ui components configuration
```

### `src/` (main app)
```text
src/
├─ components/            # App components (including UI building blocks)
├─ hooks/                 # Custom React hooks
├─ lib/                   # Utilities / helpers / API clients
├─ pages/                 # Route-level pages (views)
├─ test/                  # Test helpers / setup (directory exists)
├─ App.tsx                # App shell: routing + providers
├─ App.test.tsx           # Basic tests
├─ main.tsx               # React entry point
├─ index.css              # Global styles (Tailwind base + app styles)
└─ vite-env.d.ts          # Vite TypeScript declarations
```

### `frontend/`
There is also a `frontend/src` directory present, suggesting either:
- an in-progress restructure, or
- a second UI workspace / earlier scaffold.

If this is unintentional duplication, consider consolidating into a single source root to avoid confusion.

---

## Notes / Next Steps (Optional)

Based on what’s already present in the repo dependencies and README direction, common next enhancements include:
- multi-repository dashboards,
- GitHub Actions workflow visualization,
- expanded analytics (since `recharts` is installed),
- stronger token handling documentation (PAT scope recommendations).

---

## License
No license file was detected in the repository metadata. Add a `LICENSE` file if you intend to open-source this project.
