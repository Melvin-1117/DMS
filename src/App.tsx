import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useGitHubConfig } from "./hooks/useGitHub";
import ConfigModal from "./components/ConfigModal";
import { fetchGitHubAPI } from "./lib/github";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  const [config, saveConfig] = useGitHubConfig();
  const [isModalOpen, setModalOpen] = useState(false);
  const [repoData, setRepoData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const isConfigured = config.token && config.owner && config.repo;

  useEffect(() => {
    if (isConfigured) {
      fetchGitHubAPI(`/repos/${config.owner}/${config.repo}`, config)
        .then((data) => {
          setRepoData(data);
          setError(null);
        })
        .catch((err) => {
          console.error(err);
          setError(
            "Failed to fetch repository data. Please check your configuration and token permissions."
          );
          setRepoData(null);
        });
    }
  }, [config, isConfigured]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <div className="app-container">
            <header>
              <h1>CI/CD Monitor</h1>
              <button onClick={() => setModalOpen(true)}>Configure</button>
            </header>
            <main>
              {error && <div className="error-message">{error}</div>}
              {!isConfigured && (
                <div className="welcome-message">
                  <h2>Welcome!</h2>
                  <p>
                    Please configure your GitHub repository to start monitoring.
                  </p>
                </div>
              )}
              {isConfigured && repoData && (
                <div className="repo-info">
                  <h2>{repoData.full_name}</h2>
                  <p>{repoData.description}</p>
                  <p>
                    <a
                      href={repoData.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Go to Repository
                    </a>
                  </p>
                </div>
              )}
            </main>
            <ConfigModal
              isOpen={isModalOpen}
              onClose={() => setModalOpen(false)}
              onSave={saveConfig}
              currentConfig={config}
            />
          </div>
          <Routes>
            <Route path="/" element={<Index />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
