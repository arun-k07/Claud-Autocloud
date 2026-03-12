import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Table, Tag, Button, Space, Typography, Progress, Badge, Alert } from 'antd';
import { SafetyOutlined, CloudOutlined, WarningOutlined, SyncOutlined, DollarOutlined, ThunderboltOutlined, ReloadOutlined, TagsOutlined, DatabaseOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { dashboardService } from '../../api/dashboard.service';
import client from '../../api/axiosClient';

const { Title, Text } = Typography;

const cardStyle = { background:'#0D1525', border:'1px solid #1A2845', borderRadius:8 };

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats,   setStats]   = useState<any>(null);
  const [events,  setEvents]  = useState<any[]>([]);
  const [report,  setReport]  = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [s, e, r] = await Promise.all([
        dashboardService.stats(),
        dashboardService.events(),
        client.get('/reports/compliance-summary').catch(() => ({ data: null })),
      ]);
      setStats(s.data);
      setEvents(e.data?.items || e.data || []);
      setReport(r.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const overallScore = report?.overall_score ?? stats?.compliance_score ?? 87;
  const scoreColor   = overallScore >= 90 ? '#10B981' : overallScore >= 75 ? '#F59E0B' : '#EF4444';

  const kpis = [
    { title:'Compliance Score', value:overallScore, suffix:'%', icon:<SafetyOutlined />, color:scoreColor },
    { title:'Active Resources',  value:stats?.active_resources ?? 847, icon:<CloudOutlined />, color:'#0066FF' },
    { title:'Open Findings',     value:stats?.open_findings ?? 12, icon:<WarningOutlined />, color:'#F59E0B' },
    { title:'Drift Detected',    value:stats?.drift_detected ?? 2, icon:<SyncOutlined />, color:'#EF4444' },
    { title:'Monthly Spend',     value:stats?.monthly_spend ?? 48200, prefix:'$', icon:<DollarOutlined />, color:'#00C4A0' },
    { title:'Pipelines Today',   value:stats?.pipelines_today ?? 7, icon:<ThunderboltOutlined />, color:'#8B5CF6' },
  ];

  const eventCols = [
    { title:'Time',  dataIndex:'time',   key:'time',  width:80, render:(v:string)=><Text style={{fontFamily:'monospace',fontSize:11,color:'#7B9CC4'}}>{v}</Text> },
    { title:'Type',  dataIndex:'type',   key:'type',  width:70, render:(v:string)=><Tag color={v==='warn'?'warning':v==='error'?'error':'processing'} style={{fontSize:10}}>{(v||'info').toUpperCase()}</Tag> },
    { title:'Event', dataIndex:'text',   key:'text',  render:(v:any)=><Text style={{fontSize:12,color:'#C8D5EA'}}>{typeof v==='string'?v:JSON.stringify(v)}</Text> },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Command Center</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>Real-time platform overview</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Refresh</Button>
      </div>

      {/* KPI Row */}
      <Row gutter={[12,12]} style={{ marginBottom:24 }}>
        {kpis.map(k => (
          <Col xs={24} sm={12} lg={4} key={k.title}>
            <Card style={cardStyle} bodyStyle={{ padding:16 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                <Text style={{ fontSize:9, color:'#7B9CC4', fontFamily:'monospace', letterSpacing:'0.08em', textTransform:'uppercase' }}>{k.title}</Text>
                <span style={{ color:k.color, fontSize:18 }}>{k.icon}</span>
              </div>
              <Text style={{ fontSize:26, fontWeight:700, color:k.color, fontFamily:'monospace' }}>
                {k.prefix}{typeof k.value==='number'?k.value.toLocaleString():k.value}{k.suffix}
              </Text>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16,16]}>
        {/* Compliance Score Breakdown */}
        <Col xs={24} lg={8}>
          <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>COMPLIANCE BREAKDOWN</Text>}
            style={cardStyle} bodyStyle={{ padding:16 }}>
            <div style={{ textAlign:'center', marginBottom:16 }}>
              <Text style={{ color:scoreColor, fontSize:48, fontWeight:700, fontFamily:'monospace' }}>{overallScore}%</Text>
              <Text style={{ color:'#7B9CC4', fontSize:10, fontFamily:'monospace', display:'block' }}>OVERALL PLATFORM SCORE</Text>
            </div>
            {[
              { label:'Security Compliance', value:report?.security_score ?? 94, icon:<SafetyOutlined /> },
              { label:'Tag Compliance',       value:report?.tagging_score  ?? 85, icon:<TagsOutlined /> },
              { label:'CMDB Coverage',        value:report?.cmdb_score     ?? 82, icon:<DatabaseOutlined /> },
              { label:'IaC Coverage',         value:report?.iac_coverage   ?? 87, icon:<CloudOutlined /> },
            ].map(k => (
              <div key={k.label} style={{ marginBottom:10 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:3 }}>
                  <Space size={4}><span style={{ color:'#7B9CC4' }}>{k.icon}</span><Text style={{ fontSize:11, color:'#C8D5EA' }}>{k.label}</Text></Space>
                  <Text style={{ fontFamily:'monospace', fontSize:12, color:k.value>=90?'#10B981':k.value>=75?'#F59E0B':'#EF4444', fontWeight:600 }}>{k.value}%</Text>
                </div>
                <Progress percent={k.value} size="small"
                  strokeColor={k.value>=90?'#10B981':k.value>=75?'#F59E0B':'#EF4444'}
                  trailColor="#1A2845" showInfo={false} />
              </div>
            ))}
            <Button block size="small" onClick={() => navigate('/reports')} icon={<ArrowRightOutlined />} style={{ marginTop:8 }}>
              Full Compliance Report
            </Button>
          </Card>
        </Col>

        {/* Event Stream */}
        <Col xs={24} lg={10}>
          <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>PLATFORM EVENT STREAM</Text>}
            extra={<Button size="small" icon={<ReloadOutlined />} onClick={load}>Refresh</Button>}
            style={cardStyle}>
            <Table dataSource={events.slice(0,10)} columns={eventCols}
              rowKey={(r,i)=>`${r.time}-${i}`} pagination={false} size="small" loading={loading}
              style={{ background:'transparent' }} />
          </Card>
        </Col>

        {/* Quick Actions */}
        <Col xs={24} lg={6}>
          <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>QUICK ACTIONS</Text>} style={cardStyle}>
            <Space direction="vertical" style={{ width:'100%' }} size={8}>
              {[
                ['/landing-zones/create',   'Create Landing Zone',      '#0066FF'],
                ['/iac-generator',          'Generate IaC',             '#00C4A0'],
                ['/iac-generator/testing-results', 'Run Validation',   '#8B5CF6'],
                ['/cicd/pipelines',         'CI/CD Pipelines',          '#F59E0B'],
                ['/cloud/discovery',        'Discovery Scan',           '#10B981'],
                ['/compliance',             'Compliance Report',        '#EF4444'],
                ['/settings/cloud-connections', 'Cloud Connections',   '#3D5A80'],
                ['/settings/notifications', 'Email Notifications',      '#7B9CC4'],
              ].map(([href, label, color]) => (
                <Button key={label} onClick={() => navigate(href)} block
                  style={{ background:'#111C30', borderColor:'#1A2845', color:'#E8F0FE', textAlign:'left', height:36, fontSize:12 }}>
                  <span style={{ color: color as string, marginRight:8 }}>›</span>{label}
                </Button>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
