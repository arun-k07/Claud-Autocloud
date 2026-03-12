import client from './axiosClient';
import type { TerraformFile, ComplianceGate, GenerateRequest, GenerateResponse, PushToScmRequest, PushToScmResponse } from '../types/api.types';

export const terraformService = {
  resources:        (cloud: string)           => client.get<Record<string,string[]>>(`/terraform/resources?cloud=${cloud}`),
  files:            ()                         => client.get<TerraformFile[]>('/terraform/files'),
  gates:            ()                         => client.get<ComplianceGate[]>('/terraform/gates'),
  preview:          (filename: string)         => client.get<{filename:string;content:string}>(`/terraform/preview/${filename}`),
  generate:         (d: GenerateRequest)       => client.post<GenerateResponse>('/terraform/generate', d),
  pushToScm:        (d: PushToScmRequest)      => client.post<PushToScmResponse>('/terraform/push-to-scm', d),
  download:         (params?: Record<string,string>) => client.get('/terraform/download', { params, responseType: 'blob' }),
};
