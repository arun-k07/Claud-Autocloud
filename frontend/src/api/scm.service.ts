import client from './axiosClient';
import type { ScmConnection, ScmRepo } from '../types/api.types';

export const scmService = {
  list:     ()                     => client.get<ScmConnection[]>('/scm/connections'),
  get:      (id: string)           => client.get<ScmConnection>(`/scm/connections/${id}`),
  create:   (d: any)               => client.post<ScmConnection>('/scm/connections', d),
  remove:   (id: string)           => client.delete(`/scm/connections/${id}`),
  test:     (id: string)           => client.post(`/scm/connections/${id}/test`),
  repos:    (id: string)           => client.get<ScmRepo[]>(`/scm/connections/${id}/repos`),
  branches: (id: string, repo: string) => client.get<string[]>(`/scm/connections/${id}/branches?repo=${repo}`),
};
