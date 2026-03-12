import client from './axiosClient';
import type { Finding, ComplianceScore } from '../types/api.types';

export const complianceService = {
  score:     ()            => client.get<ComplianceScore>('/compliance/score'),
  findings:  (params?: any)=> client.get<Finding[]>('/compliance/findings', { params }),
  suppress:  (id:string)   => client.post(`/compliance/findings/${id}/suppress`),
  remediate: (id:string)   => client.post(`/compliance/findings/${id}/remediate`),
};
