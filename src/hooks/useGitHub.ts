import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  GitHubConfig, 
  MultiRepoConfig,
  BuildStatus, 
  WorkflowRun, 
  Commit, 
  Deployment,
  fetchWorkflowStatus, 
  fetchRecentCommits,
  fetchDeployments
} from '@/lib/github';
import { useBuildStatusNotifications } from './useNotifications';

export function useGitHubConfig(): {
  config: GitHubConfig | null;
  configs: GitHubConfig[];
  activeConfig: GitHubConfig | null;
  saveConfig: (config: GitHubConfig) => void;
  addConfig: (config: GitHubConfig) => void;
  removeConfig: (id: string) => void;
  setActiveConfig: (id: string | null) => void;
  clearConfig: () => void;
} {
  const [multiRepoConfig, setMultiRepoConfig] = useState<MultiRepoConfig>(() => {
    // Try to load from localStorage
    const stored = localStorage.getItem('github_multi_repo_config');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error('Error parsing stored config:', e);
      }
    }
    
    // Fallback to single repo config for backward compatibility
    const token = import.meta.env.VITE_GITHUB_TOKEN || localStorage.getItem('github_token') || '';
    const owner = import.meta.env.VITE_GITHUB_OWNER || localStorage.getItem('github_owner') || '';
    const repo = import.meta.env.VITE_GITHUB_REPO || localStorage.getItem('github_repo') || '';
    
    if (token && owner && repo) {
      const config: GitHubConfig = { 
        token, 
        owner, 
        repo, 
        id: 'default',
        name: `${owner}/${repo}`
      };
      return {
        repos: [config],
        activeRepoId: 'default'
      };
    }
    
    return { repos: [], activeRepoId: null };
  });

  const activeConfig = multiRepoConfig.repos.find(r => r.id === multiRepoConfig.activeRepoId) || null;
  const config = activeConfig; // For backward compatibility

  const saveConfig = (newConfig: GitHubConfig) => {
    const configToSave = {
      ...newConfig,
      id: newConfig.id || `repo-${Date.now()}`,
      name: newConfig.name || `${newConfig.owner}/${newConfig.repo}`
    };
    
    const existingIndex = multiRepoConfig.repos.findIndex(r => r.id === configToSave.id);
    let updatedRepos: GitHubConfig[];
    
    if (existingIndex >= 0) {
      updatedRepos = [...multiRepoConfig.repos];
      updatedRepos[existingIndex] = configToSave;
    } else {
      updatedRepos = [...multiRepoConfig.repos, configToSave];
    }
    
    const updated = {
      repos: updatedRepos,
      activeRepoId: configToSave.id
    };
    
    setMultiRepoConfig(updated);
    localStorage.setItem('github_multi_repo_config', JSON.stringify(updated));
  };

  const addConfig = (newConfig: GitHubConfig) => {
    const configToAdd = {
      ...newConfig,
      id: newConfig.id || `repo-${Date.now()}`,
      name: newConfig.name || `${newConfig.owner}/${newConfig.repo}`
    };
    
    const updated = {
      repos: [...multiRepoConfig.repos, configToAdd],
      activeRepoId: configToAdd.id
    };
    
    setMultiRepoConfig(updated);
    localStorage.setItem('github_multi_repo_config', JSON.stringify(updated));
  };

  const removeConfig = (id: string) => {
    const updatedRepos = multiRepoConfig.repos.filter(r => r.id !== id);
    const newActiveId = updatedRepos.length > 0 
      ? (multiRepoConfig.activeRepoId === id ? updatedRepos[0].id : multiRepoConfig.activeRepoId)
      : null;
    
    const updated = {
      repos: updatedRepos,
      activeRepoId: newActiveId
    };
    
    setMultiRepoConfig(updated);
    localStorage.setItem('github_multi_repo_config', JSON.stringify(updated));
  };

  const setActiveConfig = (id: string | null) => {
    const updated = {
      ...multiRepoConfig,
      activeRepoId: id
    };
    setMultiRepoConfig(updated);
    localStorage.setItem('github_multi_repo_config', JSON.stringify(updated));
  };

  const clearConfig = () => {
    setMultiRepoConfig({ repos: [], activeRepoId: null });
    localStorage.removeItem('github_multi_repo_config');
    // Also clear old single-repo storage for cleanup
    localStorage.removeItem('github_token');
    localStorage.removeItem('github_owner');
    localStorage.removeItem('github_repo');
  };

  useEffect(() => {
    const handleStorageChange = () => {
      const stored = localStorage.getItem('github_multi_repo_config');
      if (stored) {
        try {
          setMultiRepoConfig(JSON.parse(stored));
        } catch (e) {
          console.error('Error parsing stored config:', e);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return { 
    config, 
    configs: multiRepoConfig.repos,
    activeConfig,
    saveConfig, 
    addConfig,
    removeConfig,
    setActiveConfig,
    clearConfig 
  };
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

export function useGitHubData(config: GitHubConfig | null, pollingInterval: number = 120000) {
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
    queryKey: ['workflowStatus', config?.id || config?.owner, config?.repo],
    queryFn: async () => {
      if (!config) return { status: null as BuildStatus | null, run: null };
      const includeJobs = true; // Always include jobs for granular insights
      return fetchWorkflowStatus(config, includeJobs);
    },
    enabled: !!config,
    refetchInterval: (query) => {
      // Only poll when tab is visible
      if (!isVisible) return false;
      // Poll every 2 minutes (120000ms) by default
      return pollingInterval;
    },
    staleTime: 0, // Always refetch when config changes
  });

  // Fetch commits
  const {
    data: commits = [],
    isLoading: isCommitsLoading,
    refetch: refetchCommits,
  } = useQuery({
    queryKey: ['commits', config?.id || config?.owner, config?.repo],
    queryFn: async () => {
      if (!config) return [];
      return fetchRecentCommits(config, 5, 1);
    },
    enabled: !!config,
    refetchInterval: (query) => {
      if (!isVisible) return false;
      return pollingInterval;
    },
    staleTime: 0, // Always refetch when config changes
  });

  // Fetch deployments
  const {
    data: deployments = [],
    isLoading: isDeploymentsLoading,
    refetch: refetchDeployments,
  } = useQuery({
    queryKey: ['deployments', config?.id || config?.owner, config?.repo],
    queryFn: async () => {
      if (!config) return [];
      return fetchDeployments(config);
    },
    enabled: !!config,
    refetchInterval: (query) => {
      if (!isVisible) return false;
      return pollingInterval;
    },
    staleTime: 0, // Always refetch when config changes
  });

  // Refetch data when config changes
  useEffect(() => {
    if (config) {
      // Invalidate and refetch queries when config changes
      queryClient.invalidateQueries({ queryKey: ['workflowStatus', config.owner, config.repo] });
      queryClient.invalidateQueries({ queryKey: ['commits', config.id || config.owner, config.repo] });
      queryClient.invalidateQueries({ queryKey: ['deployments', config.owner, config.repo] });
    }
  }, [config?.id, config?.owner, config?.repo, queryClient]);

  // Track status changes for notifications and favicon
  const currentStatus = statusData?.status || null;
  useBuildStatusNotifications(previousStatusRef.current, currentStatus, config);

  // Update favicon based on build status
  useEffect(() => {
    if (!currentStatus) return;
    
    const link = document.querySelector("link[rel*='icon']") as HTMLLinkElement || document.createElement('link');
    link.type = 'image/svg+xml';
    link.rel = 'icon';
    
    let faviconSvg = '';
    switch (currentStatus) {
      case 'success':
        faviconSvg = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%2322c55e"/></svg>';
        break;
      case 'failure':
        faviconSvg = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%23ef4444"/></svg>';
        break;
      case 'pending':
        faviconSvg = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%233b82f6"/></svg>';
        break;
      default:
        faviconSvg = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%236b7280"/></svg>';
    }
    
    link.href = faviconSvg;
    if (!document.querySelector("link[rel*='icon']")) {
      document.getElementsByTagName('head')[0].appendChild(link);
    }
  }, [currentStatus]);

  useEffect(() => {
    if (currentStatus !== previousStatusRef.current) {
      previousStatusRef.current = currentStatus;
    }
  }, [currentStatus]);

  const refresh = useCallback(() => {
    if (config) {
      void refetchStatus();
      void refetchCommits();
      void refetchDeployments();
    }
  }, [config, refetchStatus, refetchCommits, refetchDeployments]);

  return {
    buildStatus: statusData?.status || null,
    workflowRun: statusData?.run || null,
    commits: commits as Commit[],
    deployments: deployments as Deployment[],
    isLoading: isStatusLoading || isCommitsLoading || isDeploymentsLoading,
    lastUpdated: statusUpdatedAt ? new Date(statusUpdatedAt) : null,
    refresh,
  };
}
