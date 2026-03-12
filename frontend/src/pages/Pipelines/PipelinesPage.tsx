import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Space, Typography, Steps, message } from 'antd';
import { ReloadOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { pipelinesService } from '../../api/pipelines.service';

const { Title, Text } = Typography;
const STAGE_NAMES = ['Source Checkout','Secrets Scan','SAST Analysis','Policy Gate','Terraform Plan','Approval Gate','Terraform Apply','Drift Check'];

export default function PipelinesPage() {
  const [data, setData]       = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => { setLoading(true); try { const r=await pipelinesService.list(); setData(r.data||[]); } catch {} finally { setLoading(false); } };
  useEffect(()=>{ load(); },[]);

  const handleApprove = async (id:string) => { try { await pipelinesService.approve(id); message.success('Approved'); load(); } catch { message.error('Failed'); } };
  const handleReject  = async (id:string) => { try { await pipelinesService.reject(id);  message.success('Rejected'); load(); } catch { message.error('Failed'); } };

  const expandedRow = (r:any) => (
    <div style={{ padding:'8px 0' }}>
      <Steps size="small" current={r.stages?.findIndex((s:any)=>s.status==='running')}
        status={r.status==='failed'?'error':'process'}
        items={(r.stages||STAGE_NAMES.map((n,i)=>({name:n,status:i<3?'success':i===3?'process':'wait'}))).map((s:any,i:number)=>({
          title:<Text style={{fontSize:11,color:'#C8D5EA'}}>{s.name||STAGE_NAMES[i]}</Text>,
          status:s.status==='success'?'finish':s.status==='running'?'process':s.status==='failed'?'error':'wait',
        }))}
      />
    </div>
  );

  const columns = [
    { title:'Name',      dataIndex:'name',        render:(v:string)=><Text style={{fontFamily:'monospace',color:'#E8F0FE'}}>{v}</Text> },
    { title:'Status',    dataIndex:'status',       render:(v:string)=><Tag color={v==='success'?'success':v==='running'?'processing':v==='failed'?'error':'default'}>{v?.toUpperCase()}</Tag> },
    { title:'Env',       dataIndex:'environment',  render:(v:string)=><Tag>{(v||'PROD').toUpperCase()}</Tag> },
    { title:'Started',   dataIndex:'created_at',   render:(v:string)=>v?new Date(v).toLocaleString():'—' },
    { title:'Actions',   key:'a', render:(_:any,r:any)=>(
      <Space>
        {r.status==='pending_approval' && <>
          <Button size="small" type="primary" icon={<CheckOutlined/>} onClick={()=>handleApprove(r.id)}>Approve</Button>
          <Button size="small" danger icon={<CloseOutlined/>} onClick={()=>handleReject(r.id)}>Reject</Button>
        </>}
      </Space>
    )},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>CI/CD Pipelines</Title>
        <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
      </div>
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} expandable={{ expandedRowRender:expandedRow }} pagination={{ pageSize:20 }} />
      </Card>
    </div>
  );
}
