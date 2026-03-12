import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Space, Typography } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import client from '../../api/axiosClient';

const { Title, Text } = Typography;
const EVENT_TYPES = ['AUTH','CHANGE','POLICY','DEPLOY','SCAN'];

export default function AuditPage() {
  const [data, setData]       = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter]   = useState('');

  const load = async () => {
    setLoading(true);
    try { const r=await client.get('/audit', { params: filter?{event_type:filter}:{} }); setData(r.data?.items||r.data||[]); }
    catch {} finally { setLoading(false); }
  };
  useEffect(()=>{ load(); },[filter]);

  const columns = [
    { title:'Time',   dataIndex:'time',   render:(v:string)=><Text style={{fontFamily:'monospace',fontSize:11,color:'#7B9CC4'}}>{v}</Text> },
    { title:'Actor',  dataIndex:'actor',  render:(v:string)=><Text style={{fontFamily:'monospace',fontSize:11,color:'#C8D5EA'}}>{v}</Text> },
    { title:'Action', dataIndex:'action', render:(v:string)=><Text style={{fontSize:12,color:'#E8F0FE'}}>{v}</Text> },
    { title:'Result', dataIndex:'result', render:(v:string)=><Tag color={v==='SUCCESS'?'success':'error'}>{v}</Tag> },
    { title:'IP',     dataIndex:'ip',     render:(v:string)=><Text style={{fontFamily:'monospace',fontSize:10,color:'#7B9CC4'}}>{v}</Text> },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:24 }}>
        <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Audit Logs</Title>
        <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
      </div>
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}
        title={<Space>
          {EVENT_TYPES.map(t=><Button key={t} size="small" type={filter===t?'primary':'default'} onClick={()=>setFilter(filter===t?'':t)}>{t}</Button>)}
        </Space>}>
        <Table dataSource={data} columns={columns} rowKey={(r:any,i:any)=>`${r.time}-${i}`} loading={loading} size="small" pagination={{ pageSize:50 }} />
      </Card>
    </div>
  );
}
