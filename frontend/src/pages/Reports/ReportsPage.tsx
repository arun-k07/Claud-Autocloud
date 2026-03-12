import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Button, Table, Tag, Typography, Space, Progress, Alert, Divider, Badge, message } from 'antd';
import { DownloadOutlined, ReloadOutlined, PlayCircleOutlined, MailOutlined, BarChartOutlined, SafetyOutlined, TagsOutlined, DatabaseOutlined } from '@ant-design/icons';
import client from '../../api/axiosClient';

const { Title, Text } = Typography;

export default function ReportsPage() {
  const [complianceReport, setComplianceReport] = useState<any>(null);
  const [savingsReport,    setSavingsReport]    = useState<any>(null);
  const [reports,          setReports]          = useState<any[]>([]);
  const [loading,          setLoading]          = useState(false);
  const [generating,       setGenerating]       = useState(false);
  const [sending,          setSending]          = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [c, s, r] = await Promise.all([
        client.get('/reports/compliance-summary'),
        client.get('/reports/finops-savings'),
        client.get('/notifications/reports'),
      ]);
      setComplianceReport(c.data);
      setSavingsReport(s.data);
      setReports((r.data as any)?.items || r.data || []);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await client.post('/notifications/reports/generate');
      message.success('Daily report generated and queued for email delivery');
      setTimeout(load, 1500);
    } catch { message.error('Report generation failed'); }
    finally { setGenerating(false); }
  };

  const handleSendNow = async () => {
    setSending(true);
    try {
      await client.post('/notifications/send-report-now');
      message.success('Report sent to all configured recipients');
    } catch { message.error('Send failed — check SMTP configuration in Settings → Notifications'); }
    finally { setSending(false); }
  };

  const reportCols = [
    { title:'Generated',  dataIndex:'generated_at', render:(v:string) => <Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4' }}>{v ? new Date(v).toLocaleString() : '—'}</Text> },
    { title:'Type',       dataIndex:'report_type',  render:(v:string) => <Tag style={{ fontFamily:'monospace', fontSize:10 }}>{(v||'DAILY').toUpperCase()}</Tag> },
    { title:'Status',     dataIndex:'status',       render:(v:string) => <Badge status={v==='sent'?'success':v==='failed'?'error':'processing'} text={<Text style={{ fontSize:11 }}>{(v||'sent').toUpperCase()}</Text>} /> },
    { title:'Recipients', dataIndex:'recipient_count', render:(v:number) => <Text style={{ fontFamily:'monospace', fontSize:11 }}>{v ?? 0}</Text> },
    { title:'Actions',    key:'a', render:(_:any, r:any) => (
      <Button size="small" icon={<DownloadOutlined />} onClick={() => message.info('PDF export coming soon')}>Export PDF</Button>
    )},
  ];

  const savingsCols = [
    { title:'Resource',       dataIndex:'resource',       render:(v:string) => <Text style={{ fontFamily:'monospace', fontSize:11, color:'#E8F0FE' }}>{v}</Text> },
    { title:'Cloud',          dataIndex:'cloud',          width:70, render:(v:string) => <Tag color={v==='aws'?'orange':v==='azure'?'blue':'green'}>{v?.toUpperCase()}</Tag> },
    { title:'Recommendation', dataIndex:'recommendation', render:(v:string) => <Text style={{ fontSize:12, color:'#C8D5EA' }}>{v}</Text> },
    { title:'Monthly Savings',dataIndex:'savings',        width:130, render:(v:number) => <Text style={{ fontFamily:'monospace', color:'#10B981', fontWeight:600 }}>${v?.toLocaleString()}</Text> },
    { title:'Effort',         dataIndex:'effort',         width:80,  render:(v:string) => <Tag color={v==='low'?'success':v==='medium'?'warning':'error'}>{v?.toUpperCase()}</Tag> },
  ];

  const cr = complianceReport;
  const scoreColor = (s:number) => s >= 90 ? '#10B981' : s >= 75 ? '#F59E0B' : '#EF4444';

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Reports & Insights</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>Compliance · Cost · Security · Infrastructure · Daily email delivery</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Refresh</Button>
          <Button icon={<PlayCircleOutlined />} onClick={handleGenerate} loading={generating}>Generate Report</Button>
          <Button type="primary" icon={<MailOutlined />} onClick={handleSendNow} loading={sending}>Send Now</Button>
        </Space>
      </div>

      {/* Compliance Report Card */}
      {cr && (
        <Card title={
          <Space><SafetyOutlined style={{ color:'#0066FF' }} /><Text style={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>COMPLIANCE SUMMARY</Text>
          <Text style={{ color:'#3D5A80', fontFamily:'monospace', fontSize:10 }}>{new Date(cr.generated_at).toLocaleString()}</Text></Space>
        } style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
          <Row gutter={[16,16]}>
            <Col xs={24} sm={5}>
              <div style={{ textAlign:'center' }}>
                <Text style={{ color:'#7B9CC4', fontSize:10, fontFamily:'monospace', display:'block' }}>OVERALL SCORE</Text>
                <Text style={{ color:scoreColor(cr.overall_score), fontSize:48, fontWeight:700, fontFamily:'monospace' }}>{cr.overall_score}%</Text>
              </div>
            </Col>
            {[
              { label:'Security',     value:cr.security_score,  icon:<SafetyOutlined /> },
              { label:'Tag Compliance',value:cr.tagging_score,  icon:<TagsOutlined /> },
              { label:'CMDB Coverage', value:cr.cmdb_score,     icon:<DatabaseOutlined /> },
              { label:'IaC Coverage',  value:cr.iac_coverage,   icon:<BarChartOutlined /> },
            ].map(k => (
              <Col xs={12} sm={4} key={k.label}>
                <Card style={{ background:'#111C30', border:'1px solid #1A2845', textAlign:'center' }} bodyStyle={{ padding:12 }}>
                  <Text style={{ color:'#7B9CC4', fontSize:9, fontFamily:'monospace', display:'block' }}>{k.label.toUpperCase()}</Text>
                  <Text style={{ color:scoreColor(k.value), fontSize:26, fontWeight:700, fontFamily:'monospace' }}>{k.value}%</Text>
                  <Progress percent={k.value} size="small" strokeColor={scoreColor(k.value)} trailColor="#1A2845" showInfo={false} />
                </Card>
              </Col>
            ))}
          </Row>

          {cr.top_issues?.length > 0 && (
            <>
              <Divider style={{ borderColor:'#1A2845', margin:'16px 0' }} />
              <Text style={{ color:'#7B9CC4', fontSize:10, fontFamily:'monospace', display:'block', marginBottom:8 }}>TOP ISSUES</Text>
              {cr.top_issues.map((issue:string, i:number) => (
                <div key={i} style={{ display:'flex', gap:8, padding:'4px 0', borderBottom:'1px solid #1A2845' }}>
                  <Text style={{ color:'#F59E0B', fontFamily:'monospace', fontSize:11 }}>{i+1}.</Text>
                  <Text style={{ color:'#C8D5EA', fontSize:12 }}>{issue}</Text>
                </div>
              ))}
            </>
          )}
        </Card>
      )}

      {/* Cost Savings */}
      {savingsReport && (
        <Card title={
          <Space>
            <Text style={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>COST OPTIMIZATION RECOMMENDATIONS</Text>
            <Tag color="success" style={{ fontFamily:'monospace' }}>
              ${savingsReport.total_savings?.toLocaleString()}/month potential
            </Tag>
          </Space>
        } style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
          <Table dataSource={savingsReport.items || []} columns={savingsCols} rowKey="resource"
            loading={loading} size="small" pagination={{ pageSize:10 }} />
        </Card>
      )}

      {/* Report History */}
      <Card title={<Text style={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>REPORT HISTORY</Text>}
        style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={reports} columns={reportCols} rowKey={(r:any,i:any) => `${r.generated_at}-${i}`}
          loading={loading} pagination={{ pageSize:10 }}
          locale={{ emptyText: <Text style={{ color:'#3D5A80', fontFamily:'monospace', fontSize:11 }}>No reports generated yet — click Generate Report to create one.</Text> }}
        />
      </Card>
    </div>
  );
}
