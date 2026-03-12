import client from './axiosClient';
import type { CostAnomaly, SavingsRecommendation, CostAllocation } from '../types/api.types';

export const finopsEnhancedService = {
  summary:         ()           => client.get('/finops/summary'),
  spend:           (params?:any)=> client.get('/finops/spend', { params }),
  savings:         ()           => client.get<SavingsRecommendation[]>('/finops/savings'),
  anomalies:       ()           => client.get<CostAnomaly[]>('/finops/anomalies'),
  allocation:      ()           => client.get<CostAllocation[]>('/finops/allocation'),
  showback:        ()           => client.get('/finops/showback'),
  forecast:        ()           => client.get('/finops/forecast'),
  acknowledgeAnom: (id: string) => client.post(`/finops/anomalies/${id}/acknowledge`),
  applySavings:    (id: string) => client.post(`/finops/savings/${id}/apply`),
  dismissSavings:  (id: string) => client.post(`/finops/savings/${id}/dismiss`),
  budgets:         ()           => client.get('/finops/budgets'),
  createBudget:    (d: any)     => client.post('/finops/budgets', d),
};
