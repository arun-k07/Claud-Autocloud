import client from './axiosClient';
import type { LoginRequest, LoginResponse, UserProfile } from '../types/api.types';

export const authService = {
  login:   (d: LoginRequest)  => client.post<LoginResponse>('/auth/login', d),
  me:      ()                 => client.get<UserProfile>('/auth/me'),
  logout:  ()                 => client.post('/auth/logout'),
  refresh: (token: string)    => client.post<LoginResponse>('/auth/refresh', { refresh_token: token }),
};
