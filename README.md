📊 DSM - Development Status Monitor
A modern, real-time dashboard designed to track GitHub repository activity, build statuses, and commit history through a sleek, unified interface.

📱 Overview
DSM (Development Status Monitor) is a web-based application built with React, Vite, and TypeScript. It leverages the GitHub API to provide developers and stakeholders with a high-level overview of project health, featuring real-time commit feeds, build status indicators, and repository configuration management.

✨ Key Features
🎯 Project Monitoring
Live Commit Feed: Track the latest code changes with detailed commit messages, author information, and timestamps.

Build Status Cards: Visual indicators of current build health and deployment status.

Repository Integration: Seamlessly connects to GitHub repositories using Personal Access Tokens (PAT).

🛠️ Configuration & Customization
Dynamic Config Modal: Easily update repository owners, names, and access tokens without touching the code.

State Persistence: Configuration settings are managed via custom hooks for a reactive user experience.

🎨 User Experience
Shadcn/UI Integration: Built with a premium component library including accessible accordions, dialogs, cards, and tooltips.

Responsive Design: Fully optimized for mobile and desktop viewing using Tailwind CSS and a dedicated use-mobile hook.

Interactive UI: Features toast notifications for system feedback and sleek loading skeletons for asynchronous data.

🛠️ Technical Architecture
Frontend
Framework: React 18 (TypeScript)

Build Tool: Vite

Styling: Tailwind CSS with tailwindcss-animate for smooth transitions

State Management: TanStack Query (React Query) for efficient data fetching and caching

Routing: React Router DOM

Components: Radix UI primitives via Shadcn/UI

Backend & API
Integration: GitHub REST API

Utilities: Custom GitHub hooks and utility functions for API communication

🚀 Getting Started
Prerequisites
Node.js (v18 or higher)

npm, yarn, or Bun (recommended)

Installation
Clone the repository:

Bash
git clone https://github.com/melvin-1117/dsm.git
cd dsm
Install dependencies:

Bash
npm install
# or
bun install
Run the development server:

Bash
npm run dev
Building for Production
Bash
npm run build
🗂️ Project Structure
Plaintext
src/
├── components/         # UI Components (Cards, Feeds, Modals)
│   └── ui/             # Shadcn/UI primitive components
├── hooks/              # Custom React hooks (useGitHub, use-mobile)
├── lib/                # Utility functions and API clients
├── pages/              # Application views (Index, NotFound)
├── App.tsx             # Main application routing and providers
└── main.tsx            # Entry point
🚦 Current Status
✅ Completed: Core UI framework, GitHub API integration, Repository configuration, Responsive Layout.

🔄 In Progress: Advanced analytics charts (Recharts integration), dark mode enhancements.

📋 Planned: Multi-repository support, CI/CD pipeline visualizer for GitHub Actions.

Developed by Melvin 🚀
Monitoring development, one commit at a time.
