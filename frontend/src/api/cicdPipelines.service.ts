import client from './axiosClient';

export const cicdPipelinesService = {
  list:      (params?: any)  => client.get('/cicd/pipelines', { params }),
  get:       (id: string)    => client.get(`/cicd/pipelines/${id}`),
  approve:   (id: string, stage: string) => client.post(`/cicd/pipelines/${id}/approve`, { stage }),
  reject:    (id: string, stage: string) => client.post(`/cicd/pipelines/${id}/reject`, { stage }),
  getStats:  ()              => client.get('/cicd/stats'),
};
