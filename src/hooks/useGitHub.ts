import { useState, useCallback, useEffect } from 'react';
import { 
  GitHubConfig, 
  BuildStatus, 
  WorkflowRun, 
  Commit, 
  fetchWorkflowStatus, 
  fetchRecentCommits 
} from '@/lib/github';

const STORAGE_KEY = 'github-monitor-config';

export function useGitHubConfig() {
  const [config, setConfig] = useState<GitHubConfig | null>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return null;
      }
    }
    return null;
  });

  const saveConfig = useCallback((newConfig: GitHubConfig) => {
    setConfig(newConfig);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
  }, []);

  const clearConfig = useCallback(() => {
    setConfig(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { config, saveConfig, clearConfig };
}

export function useGitHubData(config: GitHubConfig | null) {
  const [buildStatus, setBuildStatus] = useState<BuildStatus | null>(null);
  const [workflowRun, setWorkflowRun] = useState<WorkflowRun | null>(null);
  const [commits, setCommits] = useState<Commit[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    if (!config) return;

    setIsLoading(true);
    
    try {
      const [statusResult, commitsResult] = await Promise.all([
        fetchWorkflowStatus(config),
        fetchRecentCommits(config, 5),
      ]);

      setBuildStatus(statusResult.status);
      setWorkflowRun(statusResult.run || null);
      setCommits(commitsResult);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error refreshing data:', error);
      setBuildStatus('error');
    } finally {
      setIsLoading(false);
    }
  }, [config]);

  useEffect(() => {
    if (config) {
      refresh();
    } else {
      setBuildStatus(null);
      setWorkflowRun(null);
      setCommits([]);
      setLastUpdated(null);
    }
  }, [config, refresh]);

  return {
    buildStatus,
    workflowRun,
    commits,
    isLoading,
    lastUpdated,
    refresh,
  };
}
