import client from './axiosClient';
import type { Pipeline } from '../types/api.types';

export const pipelinesService = {
  list:    ()              => client.get<Pipeline[]>('/pipelines'),
  get:     (id:string)     => client.get<Pipeline>(`/pipelines/${id}`),
  approve: (id:string)     => client.post(`/pipelines/${id}/approve`),
  reject:  (id:string)     => client.post(`/pipelines/${id}/reject`),
};
