import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Typography, Button } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import client from '../../api/axiosClient';

const { Title, Text } = Typography;

export default function RbacPage() {
  const [data, setData]       = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => { setLoading(true); try{const r=await client.get('/rbac/roles');setData(r.data?.roles||r.data||[]);}catch{}finally{setLoading(false);} };
  useEffect(()=>{ load(); },[]);

  const columns = [
    { title:'Role',        dataIndex:'name',        render:(v:string)=><Text style={{fontFamily:'monospace',color:'#E8F0FE',fontWeight:600}}>{v}</Text> },
    { title:'Description', dataIndex:'description', render:(v:string)=><Text style={{color:'#C8D5EA',fontSize:12}}>{v}</Text> },
    { title:'Permissions', dataIndex:'permissions', render:(v:string[])=>(v||[]).map((p:string)=><Tag key={p} style={{fontFamily:'monospace',fontSize:10,marginBottom:2}}>{p}</Tag>) },
    { title:'Users',       dataIndex:'user_count',  render:(v:number)=><Tag color="blue">{v??0}</Tag> },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:24 }}>
        <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Identity & RBAC</Title>
        <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
      </div>
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize:20 }} />
      </Card>
    </div>
  );
}
