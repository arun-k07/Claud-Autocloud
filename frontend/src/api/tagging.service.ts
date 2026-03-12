import client from './axiosClient';

export const taggingService = {
  getPolicy:      ()        => client.get('/tagging/policy'),
  savePolicy:     (d: any)  => client.post('/tagging/policy', d),
  validateTags:   (d: any)  => client.post('/tagging/validate', d),
  getCompliance:  ()        => client.get('/tagging/compliance'),
};
