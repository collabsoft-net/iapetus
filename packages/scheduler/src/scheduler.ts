import { CloudSchedulerClient } from '@google-cloud/scheduler/build/src/v1beta1/index.js';

export const scheduler = new CloudSchedulerClient();

export const getParent = (): string => {
  const projectId = getProjectId();
  if (!projectId || projectId.length <= 0) throw new Error('Unable to determine the Google Cloud project ID');
  return scheduler.locationPath(projectId, 'europe-west1');
}

export const getNameFromIdentifier = (identifier: string): string => {
  return `${getParent()}/jobs/${identifier}`;
}

export const getIdentifierFromName = (name: string): string => {
  return name.split('/').pop() || '';
}

export const getJobs = async (pageToken?: string): Promise<Array<string>> => {
  const result: Array<string> = [];
  const [ jobs, _, response ] = await scheduler.listJobs({ pageToken });
  result.push(...jobs.filter(item => typeof item.name === 'string').map(item => getIdentifierFromName(String(item.name))));

  if (response.nextPageToken) {
    result.push(...await getJobs(response.nextPageToken));
  }

  return result;
}

export const hasJob = async (name: string): Promise<boolean> => {
  try {
    const [ existingJob ] = await scheduler.getJob({ name });
    return existingJob !== undefined;
  } catch (_ignored) {
    return false;
  }
}

export const deleteJob = async (name: string): Promise<void> => {
  if (await hasJob(name)) {
    await scheduler.deleteJob({ name });
  }
}

export const unscheduleJob = async (identifier: string): Promise<void> => {
  const projectId = getProjectId();
  if (!projectId || projectId.length <= 0) throw new Error('Unable to determine the Google Cloud project ID');
  const name = getNameFromIdentifier(identifier);
  await deleteJob(name);
}

const getProjectId = (): string|undefined => {
  return process.env.FB_PROJECTID || process.env.GCP_PROJECT || process.env.GCLOUD_PROJECT;
}
