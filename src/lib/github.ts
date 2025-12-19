import { GitHubConfig } from '../hooks/useGitHub';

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
