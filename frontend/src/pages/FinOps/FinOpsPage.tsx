import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Table, Tag, Button, Progress } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import client from '../../api/axiosClient';

const { Title, Text } = Typography;

export default function FinOpsPage() {
  const [summary, setSummary] = useState<any>(null);
  const [spend,   setSpend]   = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [s,sp] = await Promise.all([client.get('/finops/summary'), client.get('/finops/spend')]);
      setSummary(s.data); setSpend(sp.data?.items||sp.data||[]);
    } catch {} finally { setLoading(false); }
  };
  useEffect(()=>{ load(); },[]);

  const cols = [
    { title:'Service', dataIndex:'service', render:(v:string)=><Text style={{fontFamily:'monospace',color:'#E8F0FE'}}>{v}</Text> },
    { title:'Cloud',   dataIndex:'cloud',   render:(v:string)=><Tag color={v==='aws'?'orange':v==='azure'?'blue':'green'}>{v?.toUpperCase()}</Tag> },
    { title:'MTD Spend', dataIndex:'spend', render:(v:number)=><Text style={{fontFamily:'monospace',color:'#10B981'}}>${v?.toLocaleString()||0}</Text> },
    { title:'Budget',    dataIndex:'budget', render:(v:number,r:any)=><Progress percent={Math.round((r.spend/v)*100)} size="small" status={r.spend/v>0.9?'exception':'normal'} /> },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:24 }}>
        <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>FinOps & Cost</Title>
        <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
      </div>
      <Row gutter={16} style={{ marginBottom:24 }}>
        {[
          { label:'Total MTD Spend',        value:`$${(summary?.total_spend||48200).toLocaleString()}`, color:'#10B981' },
          { label:'Monthly Budget',          value:`$${(summary?.budget||60000).toLocaleString()}`,      color:'#0066FF' },
          { label:'Savings Opportunities',   value:`$${(summary?.savings_opportunities||8400).toLocaleString()}`, color:'#F59E0B' },
          { label:'Budget Utilisation',      value:`${Math.round(((summary?.total_spend||48200)/(summary?.budget||60000))*100)}%`, color:'#8B5CF6' },
        ].map(k=>(
          <Col xs={24} sm={6} key={k.label}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:16 }}>
              <Text style={{ fontSize:10, color:'#7B9CC4', fontFamily:'monospace', display:'block' }}>{k.label}</Text>
              <Text style={{ fontSize:24, fontWeight:700, color:k.color, fontFamily:'monospace' }}>{k.value}</Text>
            </Card>
          </Col>
        ))}
      </Row>
      <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>SPEND BY SERVICE</Text>} style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={spend} columns={cols} rowKey={(r:any,i:any)=>`${r.service}-${i}`} loading={loading} size="middle" pagination={{ pageSize:20 }} />
      </Card>
    </div>
  );
}
