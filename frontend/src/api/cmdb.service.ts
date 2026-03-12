import client from './axiosClient';

export const cmdbService = {
  listAssets:    (params?: any)           => client.get('/cmdb/entries', { params }),
  getAsset:      (id: string)             => client.get(`/cmdb/entries/${id}`),
  createAsset:   (d: any)                 => client.post('/cmdb/entries', d),
  updateAsset:   (id: string, d: any)     => client.put(`/cmdb/entries/${id}`, d),
  deleteAsset:   (id: string)             => client.delete(`/cmdb/entries/${id}`),
  syncFromCloud: ()                       => client.post('/cmdb/sync'),
  getStats:      ()                       => client.get('/cmdb/stats'),
};
