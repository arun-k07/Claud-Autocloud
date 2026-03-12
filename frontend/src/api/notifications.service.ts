import client from './axiosClient';

export const notificationsService = {
  getConfig:        ()          => client.get('/notifications/config'),
  saveConfig:       (d: any)    => client.post('/notifications/config', d),
  testEmail:        (email:string) => client.post('/notifications/test-email', { email }),
  listRecipients:   ()          => client.get('/notifications/recipients'),
  addRecipient:     (d: any)    => client.post('/notifications/recipients', d),
  removeRecipient:  (id:string) => client.delete(`/notifications/recipients/${id}`),
  listReports:      ()          => client.get('/notifications/reports'),
  generateReport:   ()          => client.post('/notifications/reports/generate'),
  sendTestEmail:    (email:string) => client.post('/notifications/test-email', { email }),
};
