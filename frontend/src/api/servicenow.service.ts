import client from './axiosClient';
import type { ServiceNowConfig, ChangeRequest } from '../types/api.types';

export const servicenowService = {
  getConfig:    ()         => client.get<ServiceNowConfig>('/servicenow/config'),
  saveConfig:   (d: any)   => client.post<ServiceNowConfig>('/servicenow/config', d),
  test:         ()         => client.post<{success:boolean;message:string}>('/servicenow/test'),
  listChanges:  ()         => client.get<ChangeRequest[]>('/servicenow/change-requests'),
  createChange: (d: any)   => client.post<ChangeRequest>('/servicenow/change-requests', d),
  getChange:    (id:string)=> client.get<ChangeRequest>(`/servicenow/change-requests/${id}`),
};
