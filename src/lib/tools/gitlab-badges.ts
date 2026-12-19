import 'server-only';

export interface BadgeResponse {
  schemaVersion: 1;
  label: string;
  message: string;
  color: string;
  isError?: boolean;
}

interface GitLabPipeline {
  id: number;
  status: string;
}

interface GitLabJob {
  name: string;
  status: string;
}

const PROJECT_PATH = encodeURIComponent('ariesrandy-labs4/monica');
const API_URL = `https://gitlab.com/api/v4/projects/${PROJECT_PATH}`;
const STATUS_COLORS: Record<string, string> = {
  success: '4c1',
  failed: 'e05d44',
  canceled: '9f9f9f',
  skipped: '9f9f9f',
  manual: '9f9f9f',
  pending: 'dfb317',
  running: 'dfb317',
  created: 'dfb317',
  preparing: 'dfb317',
  scheduled: 'dfb317',
  waiting_for_resource: 'dfb317',
};

export async function getPipelineBadge(): Promise<BadgeResponse> {
  const token = process.env.GITLAB_BADGE_TOKEN?.trim();
  if (!token) {
    return makeBadge('GitLabCI', 'not configured', 'lightgrey', true);
  }

  const pipelines = await fetchGitLabJson(
    `${API_URL}/pipelines?ref=main&per_page=1`,
    token,
  );
  if (!Array.isArray(pipelines)) {
    throw new Error('GitLab returned an invalid pipeline list.');
  }

  const pipeline = pipelines[0];
  if (!isPipeline(pipeline)) {
    return makeBadge('GitLabCI', 'no pipeline', 'lightgrey');
  }

  return makeBadge(
    'GitLabCI',
    pipeline.status,
    STATUS_COLORS[pipeline.status] ?? 'lightgrey',
  );
}

export async function getSentryBadge(): Promise<BadgeResponse> {
  const token = process.env.GITLAB_BADGE_TOKEN?.trim();
  if (!token) {
    return makeBadge('Sentry', 'not configured', 'lightgrey', true);
  }

  const pipelines = await fetchGitLabJson(
    `${API_URL}/pipelines?ref=main&per_page=1`,
    token,
  );
  if (!Array.isArray(pipelines)) {
    throw new Error('GitLab returned an invalid pipeline list.');
  }

  const pipeline = pipelines[0];
  if (!isPipeline(pipeline)) {
    return makeBadge('Sentry', 'no pipeline', 'lightgrey');
  }

  const jobs = await fetchGitLabJson(
    `${API_URL}/pipelines/${pipeline.id}/jobs?include_retried=false&per_page=100`,
    token,
  );
  if (!Array.isArray(jobs)) {
    throw new Error('GitLab returned an invalid jobs list.');
  }

  const sentryJob = jobs.find(
    (job): job is GitLabJob => isJob(job) && job.name === 'sentry:check',
  );
  if (!sentryJob) {
    return makeBadge('Sentry', 'not run', 'lightgrey');
  }

  return makeBadge(
    'Sentry',
    sentryJob.status,
    STATUS_COLORS[sentryJob.status] ?? 'lightgrey',
  );
}

function isPipeline(value: unknown): value is GitLabPipeline {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'status' in value &&
    typeof value.status === 'string'
  );
}

function isJob(value: unknown): value is GitLabJob {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    typeof value.name === 'string' &&
    'status' in value &&
    typeof value.status === 'string'
  );
}

async function fetchGitLabJson(url: string, token: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { 'PRIVATE-TOKEN': token },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`GitLab API returned ${response.status}.`);
  }

  return response.json();
}

function makeBadge(
  label: string,
  message: string,
  color: string,
  isError = false,
): BadgeResponse {
  return { schemaVersion: 1, label, message, color, isError };
}
