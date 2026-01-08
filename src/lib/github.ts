export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  id?: string; // Unique identifier for multi-repo support
  name?: string; // Display name for the repository
}

export interface MultiRepoConfig {
  repos: GitHubConfig[];
  activeRepoId: string | null;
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
  status?: CommitStatus | null;
}

export interface CommitStatus {
  state: 'success' | 'failure' | 'pending' | 'error';
  context?: string;
  description?: string;
  target_url?: string;
}

export interface Deployment {
  id: number;
  environment: string;
  state: 'success' | 'failure' | 'pending' | 'in_progress' | 'queued' | 'waiting' | 'cancelled';
  created_at: string;
  updated_at: string;
  ref: string;
  sha: string;
  task: string;
  description: string | null;
  original_environment: string;
  url: string;
}

export async function fetchGitHubAPI(endpoint: string, config: GitHubConfig) {
  const { token } = config;
  const response = await fetch(`https://api.github.com${endpoint}`, {
    headers: {
      Authorization: `token ${token}`,
      Accept: 'application/vnd.github.v3+json',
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

export async function fetchRecentCommits(config: GitHubConfig, count: number = 5, page: number = 1): Promise<Commit[]> {
  try {
    const commits = await fetchGitHubAPI(
      `/repos/${config.owner}/${config.repo}/commits?per_page=${count}&page=${page}`,
      config
    );
    
    if (!Array.isArray(commits)) {
      console.error('Invalid commits response:', commits);
      return [];
    }
    
    // Fetch status for each commit in parallel with timeout
    const commitsWithStatus = await Promise.allSettled(
      (commits as Commit[]).map(async (commit) => {
        try {
          // Use Promise.race to timeout status fetching after 2 seconds
          const statusPromise = fetchCommitStatus(config, commit.sha);
          const timeoutPromise = new Promise<null>((resolve) => 
            setTimeout(() => resolve(null), 2000)
          );
          const status = await Promise.race([statusPromise, timeoutPromise]);
          return { ...commit, status };
        } catch (error) {
          // Silently fail and return commit without status
          return commit;
        }
      })
    );
    
    // Extract successful results
    return commitsWithStatus
      .filter((result): result is PromiseFulfilledResult<Commit> => result.status === 'fulfilled')
      .map(result => result.value);
  } catch (error) {
    console.error('Error fetching commits:', error);
    return [];
  }
}

export async function fetchCommitStatus(config: GitHubConfig, sha: string): Promise<CommitStatus | null> {
  try {
    const status = await fetchGitHubAPI(
      `/repos/${config.owner}/${config.repo}/commits/${sha}/status`,
      config
    );
    
    if (!status || !status.state) {
      return null;
    }
    
    // The status endpoint returns a combined status
    // Map the state to our CommitStatus type
    const validStates: CommitStatus['state'][] = ['success', 'failure', 'pending', 'error'];
    const state = validStates.includes(status.state) 
      ? status.state as CommitStatus['state']
      : null;
    
    if (!state) {
      return null;
    }
    
    // Get the latest status from statuses array if available
    const latestStatus = Array.isArray(status.statuses) && status.statuses.length > 0 
      ? status.statuses[status.statuses.length - 1]
      : null;
    
    return {
      state,
      context: latestStatus?.context || undefined,
      description: latestStatus?.description || status.description || undefined,
      target_url: latestStatus?.target_url || status.target_url || undefined,
    };
  } catch (error: any) {
    // Status endpoint might not exist for all repos or commits, fail silently
    // 404 is expected for commits without status checks
    if (error?.message?.includes('404')) {
      return null;
    }
    return null;
  }
}

export async function fetchDeployments(config: GitHubConfig): Promise<Deployment[]> {
  try {
    const deployments = await fetchGitHubAPI(
      `/repos/${config.owner}/${config.repo}/deployments?per_page=10`,
      config
    );
    
    // Fetch status for each deployment
    const deploymentsWithStatus = await Promise.all(
      (deployments as any[]).map(async (deployment) => {
        try {
          const statuses = await fetchGitHubAPI(
            `/repos/${config.owner}/${config.repo}/deployments/${deployment.id}/statuses?per_page=1`,
            config
          );
          
          const latestStatus = statuses[0];
          return {
            id: deployment.id,
            environment: deployment.environment,
            state: latestStatus?.state || 'pending',
            created_at: deployment.created_at,
            updated_at: latestStatus?.updated_at || deployment.created_at,
            ref: deployment.ref,
            sha: deployment.sha,
            task: deployment.task,
            description: deployment.description,
            original_environment: deployment.original_environment,
            url: deployment.url,
          } as Deployment;
        } catch (error) {
          console.error(`Error fetching status for deployment ${deployment.id}:`, error);
          return {
            ...deployment,
            state: 'pending' as const,
          } as Deployment;
        }
      })
    );
    
    return deploymentsWithStatus;
  } catch (error) {
    console.error('Error fetching deployments:', error);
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
