import client from './axiosClient';
import type { Report, ReportTemplate } from '../types/api.types';

export const reportsService = {
  list:       ()              => client.get<Report[]>('/reports'),
  templates:  ()              => client.get<ReportTemplate[]>('/reports/templates'),
  generate:   (d: any)        => client.post<Report>('/reports/generate', d),
  download:   (id: string, fmt: string) => client.get(`/reports/${id}/download?format=${fmt}`, { responseType: 'blob' }),
  delete:     (id: string)    => client.delete(`/reports/${id}`),
  schedule:   (id: string, d: any) => client.post(`/reports/${id}/schedule`, d),
  executive:  ()              => client.get('/reports/executive-summary'),
};
