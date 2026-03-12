import client from './axiosClient';
import type { CloudConnection, CloudConnectionCreate, ConnectionTestResult } from '../types/api.types';

export const cloudConnectionsService = {
  list:   ()                              => client.get<CloudConnection[]>('/cloud-connections'),
  get:    (id: string)                    => client.get<CloudConnection>(`/cloud-connections/${id}`),
  create: (d: CloudConnectionCreate)      => client.post<CloudConnection>('/cloud-connections', d),
  update: (id: string, d: Partial<CloudConnectionCreate>) => client.put<CloudConnection>(`/cloud-connections/${id}`, d),
  remove: (id: string)                    => client.delete(`/cloud-connections/${id}`),
  test:   (id: string)                    => client.post<ConnectionTestResult>(`/cloud-connections/${id}/test`),
};
