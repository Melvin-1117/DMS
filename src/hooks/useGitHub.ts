import { useState, useCallback, useEffect } from 'react';
import { 
  GitHubConfig, 
  BuildStatus, 
  WorkflowRun, 
  Commit, 
  fetchWorkflowStatus, 
  fetchRecentCommits 
} from '@/lib/github';

export function useGitHubConfig(): [GitHubConfig, (config: GitHubConfig) => void] {
  const [config, setConfig] = useState<GitHubConfig>({
    token: import.meta.env.VITE_GITHUB_TOKEN || localStorage.getItem('github_token') || '',
    owner: import.meta.env.VITE_GITHUB_OWNER || localStorage.getItem('github_owner') || '',
    repo: import.meta.env.VITE_GITHUB_REPO || localStorage.getItem('github_repo') || '',
  });

  const saveConfig = (newConfig: GitHubConfig) => {
    if (!import.meta.env.VITE_GITHUB_TOKEN) {
      localStorage.setItem('github_token', newConfig.token);
    }
    if (!import.meta.env.VITE_GITHUB_OWNER) {
      localStorage.setItem('github_owner', newConfig.owner);
    }
    if (!import.meta.env.VITE_GITHUB_REPO) {
      localStorage.setItem('github_repo', newConfig.repo);
    }
    setConfig(newConfig);
  };

  useEffect(() => {
    const handleStorageChange = () => {
      setConfig({
        token: import.meta.env.VITE_GITHUB_TOKEN || localStorage.getItem('github_token') || '',
        owner: import.meta.env.VITE_GITHUB_OWNER || localStorage.getItem('github_owner') || '',
        repo: import.meta.env.VITE_GITHUB_REPO || localStorage.getItem('github_repo') || '',
      });
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return [config, saveConfig];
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
