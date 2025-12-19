import { RefreshCw, Github, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BuildStatusCard } from '@/components/BuildStatusCard';
import { CommitFeed } from '@/components/CommitFeed';
import { ConfigModal } from '@/components/ConfigModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useGitHubConfig, useGitHubData } from '@/hooks/useGitHub';
import { cn } from '@/lib/utils';

const Index = () => {
  const { config, saveConfig, clearConfig } = useGitHubConfig();
  const { buildStatus, workflowRun, commits, isLoading, lastUpdated, refresh } = useGitHubData(config);

  const formatLastUpdated = () => {
    if (!lastUpdated) return null;
    return lastUpdated.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Background gradient */}
      <div className="fixed inset-0 bg-gradient-to-br from-background via-background to-card opacity-50" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
      
      <div className="relative mx-auto max-w-3xl px-4 py-8 md:py-12">
        {/* Header */}
        <header className="mb-8 md:mb-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
                <Github className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
                  CI/CD Monitor
                </h1>
                {config && (
                  <p className="font-mono text-xs text-muted-foreground">
                    {config.owner}/{config.repo}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {lastUpdated && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span className="hidden sm:inline">Updated:</span>
                  <span className="font-mono">{formatLastUpdated()}</span>
                </div>
              )}
              
              <ThemeToggle />
              
              <Button
                variant="outline"
                size="sm"
                onClick={refresh}
                disabled={isLoading || !config}
                className="gap-2 border-border/50 bg-secondary/50 hover:bg-secondary hover:border-primary/50"
              >
                <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              
              <ConfigModal
                config={config}
                onSave={saveConfig}
                onClear={clearConfig}
              />
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="space-y-6">
          {/* Build Status Hero Card */}
          <section className="animate-fade-in">
            <BuildStatusCard
              status={buildStatus}
              workflowRun={workflowRun}
              isLoading={isLoading}
            />
          </section>

          {/* Commit Feed */}
          {config && (
            <section className="animate-fade-in" style={{ animationDelay: '100ms' }}>
              <CommitFeed commits={commits} isLoading={isLoading} />
            </section>
          )}

          {/* Empty state when not configured */}
          {!config && (
            <section className="animate-fade-in rounded-lg border border-dashed border-border/50 bg-card/50 p-8 text-center" style={{ animationDelay: '100ms' }}>
              <div className="mx-auto max-w-sm">
                <Github className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                <h3 className="mb-2 text-lg font-medium">Get Started</h3>
                <p className="mb-6 text-sm text-muted-foreground">
                  Configure your GitHub repository to start monitoring your CI/CD pipeline and recent commits.
                </p>
                <ConfigModal
                  config={config}
                  onSave={saveConfig}
                  onClear={clearConfig}
                />
              </div>
            </section>
          )}
        </main>

        {/* Footer */}
        <footer className="mt-12 text-center">
          <p className="text-xs text-muted-foreground/50">
            Built with GitHub Actions API • Data refreshes on demand
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
