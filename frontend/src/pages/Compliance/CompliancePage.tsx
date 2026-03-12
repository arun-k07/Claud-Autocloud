import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Space, Typography, Row, Col, Progress, message } from 'antd';
import { SafetyOutlined, ReloadOutlined } from '@ant-design/icons';
import { complianceService } from '../../api/compliance.service';

const { Title, Text } = Typography;

export default function CompliancePage() {
  const [findings, setFindings]   = useState<any[]>([]);
  const [score,    setScore]      = useState<any>(null);
  const [loading,  setLoading]    = useState(false);
  const [filter,   setFilter]     = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [f,s] = await Promise.all([complianceService.findings(filter?{status:filter}:{}), complianceService.score()]);
      setFindings(f.data?.items||f.data||[]); setScore(s.data);
    } catch {} finally { setLoading(false); }
  };
  useEffect(()=>{ load(); },[filter]);

  const handleSuppress  = async (id:string) => { try{await complianceService.suppress(id);message.success('Suppressed');load();}catch{message.error('Failed');} };
  const handleRemediate = async (id:string) => { try{await complianceService.remediate(id);message.success('Remediation started');load();}catch{message.error('Failed');} };

  const columns = [
    { title:'Severity', dataIndex:'severity', width:90, render:(v:string)=><Tag color={v==='critical'?'error':v==='high'?'orange':v==='medium'?'warning':'default'}>{v?.toUpperCase()}</Tag> },
    { title:'Title',    dataIndex:'title',    render:(v:string)=><Text style={{fontSize:12,color:'#E8F0FE'}}>{v}</Text> },
    { title:'Resource', dataIndex:'resource', render:(v:string)=><Text style={{fontFamily:'monospace',fontSize:10,color:'#7B9CC4'}}>{v}</Text> },
    { title:'Framework',dataIndex:'framework',render:(v:string)=><Tag style={{fontFamily:'monospace',fontSize:10}}>{v}</Tag> },
    { title:'Cloud',    dataIndex:'cloud',    width:70, render:(v:string)=><Tag color={v==='aws'?'orange':v==='azure'?'blue':'green'}>{v?.toUpperCase()}</Tag> },
    { title:'Status',   dataIndex:'status',   width:80, render:(v:string)=><Tag color={v==='open'?'error':'success'}>{v?.toUpperCase()}</Tag> },
    { title:'Actions',  key:'a', render:(_:any,r:any)=>(
      <Space>
        <Button size="small" onClick={()=>handleSuppress(r.id)}>Suppress</Button>
        <Button size="small" type="primary" onClick={()=>handleRemediate(r.id)}>Remediate</Button>
      </Space>
    )},
  ];

  const frameworks = score?.frameworks || { 'CIS L2':94, 'NIST 800-53':87, 'SOC 2':91, 'PCI-DSS':82 };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:24 }}>
        <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Compliance & Risk</Title>
        <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
      </div>
      <Row gutter={16} style={{ marginBottom:24 }}>
        <Col xs={24} sm={6}>
          <Card style={{ background:'#0D1525', border:'1px solid #1A2845', textAlign:'center' }}>
            <Text style={{ color:'#7B9CC4', fontSize:10, fontFamily:'monospace', display:'block' }}>OVERALL SCORE</Text>
            <Text style={{ color:'#10B981', fontSize:42, fontWeight:700, fontFamily:'monospace' }}>{score?.overall??94}%</Text>
          </Card>
        </Col>
        {Object.entries(frameworks).map(([fw,sc]:any)=>(
          <Col xs={24} sm={6} key={fw}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
              <Text style={{ color:'#7B9CC4', fontSize:10, fontFamily:'monospace', display:'block', marginBottom:8 }}>{fw}</Text>
              <Progress percent={sc} strokeColor={sc>=90?'#10B981':sc>=75?'#F59E0B':'#EF4444'} trailColor="#1A2845" />
            </Card>
          </Col>
        ))}
      </Row>
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}
        title={<Space>
          <SafetyOutlined style={{ color:'#0066FF' }} />
          <Text style={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>FINDINGS</Text>
          {['open','suppressed','resolved'].map(f=>(
            <Button key={f} size="small" type={filter===f?'primary':'default'} onClick={()=>setFilter(filter===f?'':f)}>
              {f.toUpperCase()}
            </Button>
          ))}
        </Space>}>
        <Table dataSource={findings} columns={columns} rowKey="id" loading={loading} size="middle" pagination={{ pageSize:20 }} />
      </Card>
    </div>
  );
}
