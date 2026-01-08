import { useState, useCallback, useEffect } from 'react';
import { RefreshCw, Github, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BuildStatusCard } from '@/components/BuildStatusCard';
import { CommitFeed } from '@/components/CommitFeed';
import { DeploymentCard } from '@/components/DeploymentCard';
import { ConfigModal } from '@/components/ConfigModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useGitHubConfig, useGitHubData } from '@/hooks/useGitHub';
import { fetchRecentCommits, GitHubConfig } from '@/lib/github';
import { cn } from '@/lib/utils';

const Index = () => {
  const { config, configs, activeConfig, saveConfig, addConfig, removeConfig, setActiveConfig, clearConfig } = useGitHubConfig();
  const { buildStatus, workflowRun, commits, deployments, isLoading, lastUpdated, refresh } = useGitHubData(activeConfig);
  const [commitPage, setCommitPage] = useState(1);
  const [allCommits, setAllCommits] = useState(commits);
  const [isLoadingMoreCommits, setIsLoadingMoreCommits] = useState(false);
  const [hasMoreCommits, setHasMoreCommits] = useState(true);

  const formatLastUpdated = () => {
    if (!lastUpdated) return null;
    return lastUpdated.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  // Reset commits and page when switching repositories
  useEffect(() => {
    setAllCommits([]);
    setCommitPage(1);
    setHasMoreCommits(true);
  }, [activeConfig?.id]);

  // Update commits when they change (only if we have an active config)
  useEffect(() => {
    if (activeConfig && commits) {
      setAllCommits(commits);
      setCommitPage(1);
      // If we got exactly 5 commits, there might be more
      setHasMoreCommits(commits.length >= 5);
    } else if (!activeConfig) {
      setAllCommits([]);
      setCommitPage(1);
      setHasMoreCommits(true);
    }
  }, [commits, activeConfig]);

  const handleLoadMoreCommits = useCallback(async () => {
    if (!activeConfig || isLoadingMoreCommits || !hasMoreCommits) return;
    
    setIsLoadingMoreCommits(true);
    try {
      const nextPage = commitPage + 1;
      const newCommits = await fetchRecentCommits(activeConfig, 5, nextPage);
      if (newCommits.length > 0) {
        setAllCommits(prev => [...prev, ...newCommits]);
        setCommitPage(nextPage);
        // If we got fewer than 5 commits, there are no more
        setHasMoreCommits(newCommits.length >= 5);
      } else {
        // No more commits available
        setHasMoreCommits(false);
      }
    } catch (error) {
      console.error('Error loading more commits:', error);
      setHasMoreCommits(false);
    } finally {
      setIsLoadingMoreCommits(false);
    }
  }, [activeConfig, commitPage, isLoadingMoreCommits, hasMoreCommits]);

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
                {activeConfig && (
                  <p className="font-mono text-xs text-muted-foreground">
                    {activeConfig.name || `${activeConfig.owner}/${activeConfig.repo}`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Repository Switcher */}
              {configs.length > 1 && (
                <Select
                  value={activeConfig?.id || ''}
                  onValueChange={(value) => setActiveConfig(value)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select repository" />
                  </SelectTrigger>
                  <SelectContent>
                    {configs.map((repo) => (
                      <SelectItem key={repo.id} value={repo.id || ''}>
                        {repo.name || `${repo.owner}/${repo.repo}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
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
                disabled={isLoading || !activeConfig}
                className="gap-2 border-border/50 bg-secondary/50 hover:bg-secondary hover:border-primary/50"
              >
                <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              
              <ConfigModal
                config={activeConfig}
                configs={configs}
                onSave={saveConfig}
                onAdd={addConfig}
                onRemove={removeConfig}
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

          {/* Deployment Card */}
          {activeConfig && (
            <section className="animate-fade-in" style={{ animationDelay: '150ms' }}>
              <DeploymentCard deployments={deployments} isLoading={isLoading} />
            </section>
          )}

          {/* Commit Feed */}
          {activeConfig && (
            <section className="animate-fade-in" style={{ animationDelay: '200ms' }}>
              <CommitFeed 
                commits={allCommits} 
                isLoading={isLoading && allCommits.length === 0}
                onLoadMore={handleLoadMoreCommits}
                hasMore={hasMoreCommits && allCommits.length > 0}
                isLoadingMore={isLoadingMoreCommits}
              />
            </section>
          )}

          {/* Empty state when not configured */}
          {!activeConfig && (
            <section className="animate-fade-in rounded-lg border border-dashed border-border/50 bg-card/50 p-8 text-center" style={{ animationDelay: '100ms' }}>
              <div className="mx-auto max-w-sm">
                <Github className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                <h3 className="mb-2 text-lg font-medium">Get Started</h3>
                <p className="mb-6 text-sm text-muted-foreground">
                  Configure your GitHub repository to start monitoring your CI/CD pipeline and recent commits.
                </p>
                <ConfigModal
                  config={activeConfig}
                  configs={configs}
                  onSave={saveConfig}
                  onAdd={addConfig}
                  onRemove={removeConfig}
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
