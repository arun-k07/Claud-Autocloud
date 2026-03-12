import client from './axiosClient';

export const tagGovernanceService = {
  policies:       ()                    => client.get('/tagging/policies'),
  createPolicy:   (d: any)              => client.post('/tagging/policies', d),
  updatePolicy:   (id: string, d: any)  => client.put(`/tagging/policies/${id}`, d),
  deletePolicy:   (id: string)          => client.delete(`/tagging/policies/${id}`),
  violations:     (params?: any)        => client.get('/tagging/violations', { params }),
  remediateViol:  (id: string)          => client.post(`/tagging/violations/${id}/remediate`),
  suppressViol:   (id: string)          => client.post(`/tagging/violations/${id}/suppress`),
  score:          ()                    => client.get('/tagging/score'),
  scanNow:        ()                    => client.post('/tagging/scan'),
  autoRemediate:  (policyId: string)    => client.post(`/tagging/policies/${policyId}/auto-remediate`),
};
