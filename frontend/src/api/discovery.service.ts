import client from './axiosClient';

export const discoveryService = {
  scan:           (connectionId?: string)  => client.post('/discovery/scan', { connection_id: connectionId }),
  listResources:  (params?: any)           => client.get('/discovery/resources', { params }),
  getOrphans:     ()                       => client.get('/discovery/orphans'),
  getMissingTags: ()                       => client.get('/discovery/missing-tags'),
  getUnmanaged:   ()                       => client.get('/discovery/unmanaged'),
  getSummary:     ()                       => client.get('/discovery/summary'),
};
