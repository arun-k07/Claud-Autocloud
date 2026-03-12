import client from './axiosClient';
import type { LandingZone, LandingZoneCreate } from '../types/api.types';

export const landingZonesService = {
  list:               ()              => client.get<LandingZone[]>('/landing-zones'),
  get:                (id: string)    => client.get<LandingZone>(`/landing-zones/${id}`),
  create:             (d: LandingZoneCreate) => client.post<LandingZone>('/landing-zones', d),
  remove:             (id: string)    => client.delete(`/landing-zones/${id}`),
  driftCheck:         (id: string)    => client.post(`/landing-zones/${id}/drift-check`),
  complianceAssess:   (id: string)    => client.post(`/landing-zones/${id}/compliance-assessment`),
};
