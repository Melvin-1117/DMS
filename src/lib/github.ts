export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
}

export type BuildStatus = 
  | 'success' 
  | 'failure' 
  | 'cancelled' 
  | 'pending' 
  | 'error' 
  | 'config_error' 
  | 'no_runs'
  | 'timed_out';

export interface WorkflowJob {
  id: number;
  name: string;
  status: 'queued' | 'in_progress' | 'completed' | 'waiting';
  conclusion: 'success' | 'failure' | 'cancelled' | 'skipped' | null;
  steps: WorkflowStep[];
  started_at: string | null;
  completed_at: string | null;
}

export interface WorkflowStep {
  name: string;
  status: 'queued' | 'in_progress' | 'completed';
  conclusion: 'success' | 'failure' | 'cancelled' | 'skipped' | null;
  number: number;
}

export interface WorkflowRun {
  id: number;
  name: string;
  head_branch: string;
  html_url: string;
  conclusion: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  started_at?: string | null;
  jobs?: WorkflowJob[];
}

export interface CommitAuthor {
  name: string;
  email: string;
  date: string;
}

export interface CommitDetails {
  message: string;
  author: CommitAuthor;
}

export interface CommitUser {
  login: string;
  avatar_url: string;
}

export interface Commit {
  sha: string;
  html_url: string;
  commit: CommitDetails;
  author: CommitUser | null;
}

export async function fetchGitHubAPI(endpoint: string, config: GitHubConfig) {
  const { token } = config;
  const response = await fetch(`https://api.github.com${endpoint}`, {
    headers: {
      Authorization: `token ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export async function fetchWorkflowStatus(config: GitHubConfig, includeJobs: boolean = false): Promise<{ status: BuildStatus; run?: WorkflowRun }> {
  try {
    const workflows = await fetchGitHubAPI(
      `/repos/${config.owner}/${config.repo}/actions/workflows`,
      config
    );

    if (!workflows.workflows || workflows.workflows.length === 0) {
      return { status: 'no_runs' };
    }

    // Get the first workflow
    const workflow = workflows.workflows[0];
    
    // Fetch the latest workflow runs
    const runs = await fetchGitHubAPI(
      `/repos/${config.owner}/${config.repo}/actions/workflows/${workflow.id}/runs?per_page=1`,
      config
    );

    if (!runs.workflow_runs || runs.workflow_runs.length === 0) {
      return { status: 'no_runs' };
    }

    const run = runs.workflow_runs[0] as WorkflowRun;
    const conclusion = run.conclusion;
    const status = run.status;

    let buildStatus: BuildStatus;

    if (status === 'in_progress' || status === 'queued') {
      buildStatus = 'pending';
    } else if (conclusion === 'success') {
      buildStatus = 'success';
    } else if (conclusion === 'failure') {
      buildStatus = 'failure';
    } else if (conclusion === 'cancelled') {
      buildStatus = 'cancelled';
    } else if (conclusion === 'timed_out') {
      buildStatus = 'failure'; // Map timed_out to failure as requested
    } else {
      buildStatus = 'error';
    }

    // Fetch jobs if requested and run is pending
    if (includeJobs && run.id && (buildStatus === 'pending' || buildStatus === 'success' || buildStatus === 'failure')) {
      try {
        const jobs = await fetchWorkflowJobs(config, run.id);
        run.jobs = jobs;
      } catch (error) {
        console.error('Error fetching jobs:', error);
      }
    }

    return { status: buildStatus, run };
  } catch (error) {
    console.error('Error fetching workflow status:', error);
    return { status: 'error' };
  }
}

export async function fetchWorkflowJobs(config: GitHubConfig, runId: number): Promise<WorkflowJob[]> {
  try {
    const response = await fetchGitHubAPI(
      `/repos/${config.owner}/${config.repo}/actions/runs/${runId}/jobs`,
      config
    );
    return response.jobs || [];
  } catch (error) {
    console.error('Error fetching workflow jobs:', error);
    return [];
  }
}

export function calculateDuration(startedAt: string | null | undefined, completedAt: string | null | undefined): string | null {
  if (!startedAt) return null;
  
  const start = new Date(startedAt);
  const end = completedAt ? new Date(completedAt) : new Date();
  const diffInSeconds = Math.floor((end.getTime() - start.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return `${diffInSeconds}s`;
  }
  
  const minutes = Math.floor(diffInSeconds / 60);
  const seconds = diffInSeconds % 60;
  
  if (minutes < 60) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

export async function fetchRecentCommits(config: GitHubConfig, count: number = 5): Promise<Commit[]> {
  try {
    const commits = await fetchGitHubAPI(
      `/repos/${config.owner}/${config.repo}/commits?per_page=${count}`,
      config
    );
    return commits as Commit[];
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
    return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} month${diffInMonths !== 1 ? 's' : ''} ago`;
  }

  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} year${diffInYears !== 1 ? 's' : ''} ago`;
}

export function truncateMessage(message: string, maxLength: number = 72): string {
  if (message.length <= maxLength) {
    return message;
  }
  return message.substring(0, maxLength).trim() + '...';
}
