import client from './axiosClient';

export const dashboardService = {
  stats:  () => client.get('/dashboard/stats'),
  events: () => client.get('/dashboard/events'),
};
