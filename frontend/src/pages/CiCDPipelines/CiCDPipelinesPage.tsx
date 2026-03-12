import React, { useEffect, useRef, useState } from 'react';
import { Card, Table, Tag, Button, Typography, Space, Statistic, Row, Col, Steps, Badge, Tooltip, message, Select } from 'antd';
import { ReloadOutlined, CheckOutlined, CloseOutlined, ExportOutlined, SyncOutlined } from '@ant-design/icons';
import { cicdPipelinesService } from '../../api/cicdPipelines.service';

const { Title, Text, Link } = Typography;

const STATUS_COLOR: Record<string,string> = {
  running:'processing', success:'success', failed:'error', pending:'default',
  pending_approval:'warning', cancelled:'default',
};

const PIPELINE_STAGES = ['terraform init','terraform plan','Approval 1','Approval 2','terraform apply'];

export default function CiCDPipelinesPage() {
  const [pipelines, setPipelines]   = useState<any[]>([]);
  const [stats,     setStats]       = useState<any>(null);
  const [loading,   setLoading]     = useState(false);
  const [filter,    setFilter]      = useState('');
  const pollRef = useRef<NodeJS.Timeout|null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [p, s] = await Promise.all([
        cicdPipelinesService.list(filter ? { status: filter } : {}),
        cicdPipelinesService.getStats(),
      ]);
      setPipelines(p.data?.items || p.data || []);
      setStats(s.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => {
    load();
    // Auto-poll every 10s for running pipelines
    pollRef.current = setInterval(load, 10000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [filter]);

  const handleApprove = async (id: string, stage: string) => {
    try {
      await cicdPipelinesService.approve(id, stage);
      message.success(`Stage "${stage}" approved`);
      load();
    } catch { message.error('Approval failed'); }
  };

  const handleReject = async (id: string, stage: string) => {
    try {
      await cicdPipelinesService.reject(id, stage);
      message.warning(`Stage "${stage}" rejected`);
      load();
    } catch { message.error('Rejection failed'); }
  };

  const expandedRow = (r: any) => (
    <div style={{ padding:'8px 0 0' }}>
      <Steps size="small"
        current={r.stages?.findIndex((s:any) => s.status === 'running') ?? -1}
        status={r.status === 'failed' ? 'error' : 'process'}
        items={(r.stages || PIPELINE_STAGES.map(n => ({ name:n, status:'wait' }))).map((s:any,i:number) => ({
          title: <Text style={{ fontSize:11, color:'#C8D5EA' }}>{s.name || PIPELINE_STAGES[i]}</Text>,
          status: s.status==='success'?'finish':s.status==='running'?'process':s.status==='failed'?'error':'wait',
          description: (s.status==='pending_approval' && (s.name||'').includes('Approval')) ? (
            <Space size={4}>
              <Button size="small" type="primary" icon={<CheckOutlined/>} onClick={()=>handleApprove(r.id, s.name||PIPELINE_STAGES[i])}>Approve</Button>
              <Button size="small" danger icon={<CloseOutlined/>} onClick={()=>handleReject(r.id, s.name||PIPELINE_STAGES[i])}>Reject</Button>
            </Space>
          ) : s.duration ? <Text style={{ fontSize:10, color:'#7B9CC4' }}>{s.duration}s</Text> : null,
        }))}
      />
    </div>
  );

  const columns = [
    { title:'Pipeline ID',  dataIndex:'pipeline_id',  width:110, render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#0066FF' }}>#{v}</Text> },
    { title:'Provider',     dataIndex:'scm_provider', width:90,  render:(v:string)=><Tag style={{ fontFamily:'monospace', fontSize:10 }}>{v?.toUpperCase()||'GITLAB'}</Tag> },
    { title:'Repository',   dataIndex:'repository',   render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:12, color:'#E8F0FE' }}>{v}</Text> },
    { title:'Branch',       dataIndex:'branch',       width:130, render:(v:string)=><Tag color="blue" style={{ fontFamily:'monospace', fontSize:10 }}>{v}</Tag> },
    { title:'Status',       dataIndex:'status',       width:130, render:(v:string)=>(
      <Badge status={STATUS_COLOR[v] as any}
             text={<Text style={{ fontFamily:'monospace', fontSize:11, color: v==='success'?'#10B981':v==='failed'?'#EF4444':v==='running'?'#0066FF':'#F59E0B' }}>{v?.replace('_',' ').toUpperCase()}</Text>} />
    )},
    { title:'Duration',     dataIndex:'duration',     width:80,  render:(v:number)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4' }}>{v?`${v}s`:'—'}</Text> },
    { title:'Started',      dataIndex:'started_at',   width:140, render:(v:string)=>v?<Text style={{ fontFamily:'monospace', fontSize:10, color:'#7B9CC4' }}>{new Date(v).toLocaleString()}</Text>:'—' },
    { title:'SCM Link',     dataIndex:'scm_url',      width:70,  render:(v:string)=>v?<Tooltip title={v}><Link href={v} target="_blank"><ExportOutlined /></Link></Tooltip>:'—' },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>CI/CD Pipelines</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>
            All SCM pipelines triggered by CloudPlatform · requires 2 approvals for production
          </Text>
        </div>
        <Space>
          <Select value={filter||'all'} onChange={v=>setFilter(v==='all'?'':v)} style={{ width:160 }}
            options={[{value:'all',label:'All Statuses'},{value:'running',label:'Running'},{value:'pending_approval',label:'Pending Approval'},{value:'success',label:'Success'},{value:'failed',label:'Failed'}]} />
          <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
        </Space>
      </div>

      {/* Stats row */}
      <Row gutter={16} style={{ marginBottom:24 }}>
        {[
          { label:'Total',           value: stats?.total           ?? pipelines.length,                     color:'#E8F0FE' },
          { label:'Running',         value: stats?.running         ?? pipelines.filter(p=>p.status==='running').length,         color:'#0066FF' },
          { label:'Pending Approval',value: stats?.pending_approval?? pipelines.filter(p=>p.status==='pending_approval').length, color:'#F59E0B' },
          { label:'Success (24h)',   value: stats?.success_24h     ?? pipelines.filter(p=>p.status==='success').length,          color:'#10B981' },
          { label:'Failed (24h)',    value: stats?.failed_24h      ?? pipelines.filter(p=>p.status==='failed').length,           color:'#EF4444' },
        ].map(k=>(
          <Col xs={12} sm={24/5} key={k.label}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:12 }}>
              <Text style={{ fontSize:9, color:'#7B9CC4', fontFamily:'monospace', display:'block', textTransform:'uppercase' }}>{k.label}</Text>
              <Text style={{ fontSize:22, fontWeight:700, color:k.color, fontFamily:'monospace' }}>{k.value}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Two-approval note */}
      <Card style={{ background:'#0D192A', border:'1px solid #0066FF44', marginBottom:16 }} bodyStyle={{ padding:'10px 16px' }}>
        <Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4' }}>
          ℹ Production deployments require <strong style={{ color:'#F59E0B' }}>2 independent approvals</strong> before
          <code style={{ background:'#111C30', padding:'2px 6px', borderRadius:3, marginLeft:6, color:'#00C4A0' }}>terraform apply</code> is executed.
          Approvals are logged in the audit trail.
        </Text>
      </Card>

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table
          dataSource={pipelines} columns={columns} rowKey="id"
          loading={loading} size="middle" pagination={{ pageSize:20 }}
          expandable={{ expandedRowRender: expandedRow }}
          rowClassName={(r:any) => r.status==='pending_approval' ? 'approval-row' : ''}
        />
      </Card>
    </div>
  );
}
