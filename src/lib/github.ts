export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
}

export interface WorkflowRun {
  id: number;
  name: string;
  conclusion: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  html_url: string;
  head_branch: string;
}

export interface Commit {
  sha: string;
  commit: {
    message: string;
    author: {
      name: string;
      date: string;
    };
  };
  author: {
    login: string;
    avatar_url: string;
  } | null;
  html_url: string;
}

export type BuildStatus = 'success' | 'failure' | 'cancelled' | 'pending' | 'error' | 'config_error' | 'no_runs';

export async function fetchWorkflowStatus(config: GitHubConfig): Promise<{ status: BuildStatus; run?: WorkflowRun }> {
  const { token, owner, repo } = config;
  const url = `https://api.github.com/repos/${owner}/${repo}/actions/runs?per_page=1`;

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `token ${token}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });

    if (response.status === 404) {
      return { status: 'config_error' };
    }

    if (response.status === 401) {
      return { status: 'config_error' };
    }

    if (!response.ok) {
      return { status: 'error' };
    }

    const data = await response.json();
    
    if (data.workflow_runs && data.workflow_runs.length > 0) {
      const run = data.workflow_runs[0] as WorkflowRun;
      
      if (run.status === 'in_progress' || run.status === 'queued') {
        return { status: 'pending', run };
      }
      
      const conclusion = run.conclusion as BuildStatus;
      return { status: conclusion || 'error', run };
    }
    
    return { status: 'no_runs' };
  } catch (error) {
    console.error('Error fetching workflow status:', error);
    return { status: 'error' };
  }
}

export async function fetchRecentCommits(config: GitHubConfig, count: number = 5): Promise<Commit[]> {
  const { token, owner, repo } = config;
  const url = `https://api.github.com/repos/${owner}/${repo}/commits?per_page=${count}`;

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `token ${token}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });

    if (!response.ok) {
      return [];
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching commits:', error);
    return [];
  }
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'just now';
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} week${diffInWeeks > 1 ? 's' : ''} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths} month${diffInMonths > 1 ? 's' : ''} ago`;
}

export function truncateMessage(message: string, maxLength: number = 72): string {
  const firstLine = message.split('\n')[0];
  if (firstLine.length <= maxLength) {
    return firstLine;
  }
  return firstLine.substring(0, maxLength - 3) + '...';
}
