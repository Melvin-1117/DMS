import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  GitHubConfig, 
  BuildStatus, 
  WorkflowRun, 
  Commit, 
  fetchWorkflowStatus, 
  fetchRecentCommits 
} from '@/lib/github';
import { useBuildStatusNotifications } from './useNotifications';

export function useGitHubConfig(): {
  config: GitHubConfig | null;
  saveConfig: (config: GitHubConfig) => void;
  clearConfig: () => void;
} {
  const [config, setConfig] = useState<GitHubConfig | null>(() => {
    const token = import.meta.env.VITE_GITHUB_TOKEN || localStorage.getItem('github_token') || '';
    const owner = import.meta.env.VITE_GITHUB_OWNER || localStorage.getItem('github_owner') || '';
    const repo = import.meta.env.VITE_GITHUB_REPO || localStorage.getItem('github_repo') || '';
    
    if (token && owner && repo) {
      return { token, owner, repo };
    }
    return null;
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

  const clearConfig = () => {
    if (!import.meta.env.VITE_GITHUB_TOKEN) {
      localStorage.removeItem('github_token');
    }
    if (!import.meta.env.VITE_GITHUB_OWNER) {
      localStorage.removeItem('github_owner');
    }
    if (!import.meta.env.VITE_GITHUB_REPO) {
      localStorage.removeItem('github_repo');
    }
    setConfig(null);
  };

  useEffect(() => {
    const handleStorageChange = () => {
      const token = import.meta.env.VITE_GITHUB_TOKEN || localStorage.getItem('github_token') || '';
      const owner = import.meta.env.VITE_GITHUB_OWNER || localStorage.getItem('github_owner') || '';
      const repo = import.meta.env.VITE_GITHUB_REPO || localStorage.getItem('github_repo') || '';
      
      if (token && owner && repo) {
        setConfig({ token, owner, repo });
      } else {
        setConfig(null);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return { config, saveConfig, clearConfig };
}

function usePageVisibility() {
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof document !== 'undefined') {
      return !document.hidden;
    }
    return true;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      setIsVisible(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return isVisible;
}

export function useGitHubData(config: GitHubConfig | null, pollingInterval: number = 60000) {
  const isVisible = usePageVisibility();
  const previousStatusRef = useRef<BuildStatus | null>(null);
  const queryClient = useQueryClient();

  // Fetch workflow status with jobs when pending
  const {
    data: statusData,
    isLoading: isStatusLoading,
    dataUpdatedAt: statusUpdatedAt,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: ['workflowStatus', config?.owner, config?.repo],
    queryFn: async () => {
      if (!config) return { status: null as BuildStatus | null, run: null };
      const includeJobs = true; // Always include jobs for granular insights
      return fetchWorkflowStatus(config, includeJobs);
    },
    enabled: !!config,
    refetchInterval: (query) => {
      // Only poll when tab is visible
      if (!isVisible) return false;
      // Poll every 60 seconds by default
      return pollingInterval;
    },
    staleTime: 10000, // Consider data stale after 10 seconds
  });

  // Fetch commits
  const {
    data: commits = [],
    isLoading: isCommitsLoading,
    refetch: refetchCommits,
  } = useQuery({
    queryKey: ['commits', config?.owner, config?.repo],
    queryFn: async () => {
      if (!config) return [];
      return fetchRecentCommits(config, 5);
    },
    enabled: !!config,
    refetchInterval: (query) => {
      if (!isVisible) return false;
      return pollingInterval;
    },
    staleTime: 30000, // Commits don't change as frequently
  });

  // Track status changes for notifications
  const currentStatus = statusData?.status || null;
  useBuildStatusNotifications(previousStatusRef.current, currentStatus);

  useEffect(() => {
    if (currentStatus !== previousStatusRef.current) {
      previousStatusRef.current = currentStatus;
    }
  }, [currentStatus]);

  const refresh = useCallback(() => {
    if (config) {
      void refetchStatus();
      void refetchCommits();
    }
  }, [config, refetchStatus, refetchCommits]);

  return {
    buildStatus: statusData?.status || null,
    workflowRun: statusData?.run || null,
    commits: commits as Commit[],
    isLoading: isStatusLoading || isCommitsLoading,
    lastUpdated: statusUpdatedAt ? new Date(statusUpdatedAt) : null,
    refresh,
  };
}
