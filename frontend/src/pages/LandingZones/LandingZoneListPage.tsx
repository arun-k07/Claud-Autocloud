import React, { useEffect } from 'react';
import { Table, Tag, Button, Space, Typography, Card, Popconfirm, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { PlusOutlined, SyncOutlined, EyeOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { landingZonesService } from '../../api/landingZones.service';

const { Title, Text } = Typography;

export default function LandingZoneListPage() {
  const navigate = useNavigate();
  const [data, setData]       = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);

  const load = async () => {
    setLoading(true);
    try { const r = await landingZonesService.list(); setData(r.data?.items || r.data || []); }
    catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDrift = async (id: string) => {
    try { await landingZonesService.driftCheck(id); message.success('Drift check triggered'); load(); }
    catch { message.error('Drift check failed'); }
  };

  const handleDelete = async (id: string) => {
    try { await landingZonesService.remove(id); message.success('Deleted'); load(); }
    catch { message.error('Delete failed'); }
  };

  const columns = [
    { title:'Name',    dataIndex:'name',        render:(v:string)=><Text style={{fontFamily:'monospace',color:'#E8F0FE'}}>{v}</Text> },
    { title:'Cloud',   dataIndex:'provider',    render:(v:string)=><Tag color={v==='aws'?'orange':v==='azure'?'blue':'green'}>{(v||'').toUpperCase()}</Tag> },
    { title:'Region',  dataIndex:'region',      render:(v:string)=><Text style={{fontFamily:'monospace',fontSize:11,color:'#7B9CC4'}}>{v||'—'}</Text> },
    { title:'Env',     dataIndex:'environment', render:(v:string)=><Tag>{(v||'PROD').toUpperCase()}</Tag> },
    { title:'CIDR',    dataIndex:'cidr_block',  render:(v:string)=><Text style={{fontFamily:'monospace',fontSize:11,color:'#7B9CC4'}}>{v||'—'}</Text> },
    { title:'Status',  dataIndex:'status',      render:(v:string)=><Tag color={v==='active'?'success':v==='creating'?'processing':'error'}>{(v||'active').toUpperCase()}</Tag> },
    { title:'Drift',   dataIndex:'drift_detected', render:(v:boolean)=><Tag color={v?'error':'success'}>{v?'DRIFT':'CLEAN'}</Tag> },
    { title:'Actions', key:'actions', render:(_:any,r:any)=>(
      <Space>
        <Button size="small" icon={<EyeOutlined/>}    onClick={()=>navigate(`/landing-zones/${r.id}`)}>View</Button>
        {r.drift_detected && <Button size="small" icon={<SyncOutlined/>} danger onClick={()=>handleDrift(r.id)}>Reconcile</Button>}
        <Popconfirm title="Delete this landing zone?" onConfirm={()=>handleDelete(r.id)}>
          <Button size="small" icon={<DeleteOutlined/>} danger />
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Landing Zones</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>All provisioned cloud account foundations</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined/>} onClick={()=>navigate('/landing-zones/create')}>Create Landing Zone</Button>
        </Space>
      </div>
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} size="middle" pagination={{ pageSize:20 }} />
      </Card>
    </div>
  );
}
