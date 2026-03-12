import client from './axiosClient';

export const validationService = {
  run:         (jobId?: string)  => client.post('/validation/run', { job_id: jobId }),
  getResults:  (jobId: string)   => client.get(`/validation/results/${jobId}`),
  getLatest:   ()                => client.get('/validation/results/latest'),
  getLogs:     (jobId: string, stage: string) => client.get(`/validation/logs/${jobId}/${stage}`),
};
