import client from './axiosClient';
import type { Integration, IntegrationCreate } from '../types/api.types';

export const integrationsService = {
  list:    ()                        => client.get<Integration[]>('/integrations'),
  create:  (d: IntegrationCreate)    => client.post<Integration>('/integrations', d),
  update:  (id:string, d:any)        => client.put<Integration>(`/integrations/${id}`, d),
  remove:  (id:string)               => client.delete(`/integrations/${id}`),
  test:    (id:string)               => client.post<{success:boolean;message:string}>(`/integrations/${id}/test`),
  enable:  (id:string)               => client.post(`/integrations/${id}/enable`),
  disable: (id:string)               => client.post(`/integrations/${id}/disable`),
};
