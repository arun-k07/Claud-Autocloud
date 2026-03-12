import client from './axiosClient';

export const ipamService = {
  listBlocks:     (params?: any)          => client.get('/ipam/blocks', { params }),
  createBlock:    (d: any)                => client.post('/ipam/blocks', d),
  deleteBlock:    (id: string)            => client.delete(`/ipam/blocks/${id}`),
  getBlock:       (id: string)            => client.get(`/ipam/blocks/${id}`),
  subnets:        (blockId: string)       => client.get(`/ipam/blocks/${blockId}/subnets`),
  createSubnet:   (blockId: string, d:any)=> client.post(`/ipam/blocks/${blockId}/subnets`, d),
  suggestSubnets: (blockId: string, pl:number, count?:number) => client.get(`/ipam/blocks/${blockId}/subnets/suggest?prefix_length=${pl}&count=${count||4}`),
  getUtilization: ()                      => client.get('/ipam/utilization'),
  conflictCheck:  (cidr: string)          => client.get(`/ipam/conflict-check?cidr=${encodeURIComponent(cidr)}`),
  // Frontend helper — allocate = create block with status=allocated
  allocateCIDR:   (d: any)                => client.post('/ipam/blocks', { ...d, status:'allocated' }),
  // Suggest a CIDR from available space
  suggestCIDR:    (pl: number, env: string) => client.get(`/ipam/suggest?prefix_length=${pl}&environment=${env}`),
};
