import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Table, Tag, Button, Progress, Select, Space, Statistic, Alert, Tabs } from 'antd';
import { ReloadOutlined, DollarOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import client from '../../api/axiosClient';

const { Title, Text } = Typography;
const CLOUD_COLORS: Record<string,string> = { aws:'#FF9900', azure:'#0078D4', gcp:'#34A853' };

export default function FinOpsDashboardPage() {
  const [summary,   setSummary]   = useState<any>(null);
  const [byCloud,   setByCloud]   = useState<any[]>([]);
  const [byProject, setByProject] = useState<any[]>([]);
  const [byEnv,     setByEnv]     = useState<any[]>([]);
  const [trends,    setTrends]    = useState<any[]>([]);
  const [savings,   setSavings]   = useState<any[]>([]);
  const [loading,   setLoading]   = useState(false);
  const [period,    setPeriod]    = useState('month');

  const load = async () => {
    setLoading(true);
    try {
      const [s, sp, sav] = await Promise.all([
        client.get('/finops/summary'),
        client.get('/finops/spend'),
        client.get('/finops/savings'),
      ]);
      setSummary(s.data);
      const spendData = sp.data?.items || sp.data || [];
      setByCloud(spendData.filter((x:any) => x.group_by === 'cloud' || x.cloud));
      setByProject(spendData.filter((x:any) => x.group_by === 'project' || x.project));
      setByEnv(spendData.filter((x:any) => x.group_by === 'environment' || x.environment));
      setSavings(sav.data?.items || sav.data || []);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [period]);

  const budgetPct = summary ? Math.round((summary.total_spend / summary.budget) * 100) : 0;

  const spendCols = [
    { title:'Category',   dataIndex:'name',    render:(v:string,r:any)=><Space><span style={{ width:8,height:8,borderRadius:'50%',background:CLOUD_COLORS[r.cloud]||'#7B9CC4',display:'inline-block' }}/><Text style={{ fontSize:12,color:'#E8F0FE' }}>{v||r.service||r.project||r.environment}</Text></Space> },
    { title:'Spend',      dataIndex:'spend',   render:(v:number)=><Text style={{ fontFamily:'monospace',color:'#10B981',fontWeight:600 }}>${(v||0).toLocaleString()}</Text> },
    { title:'vs Budget',  dataIndex:'budget',  render:(v:number,r:any)=>v?<Progress percent={Math.round(((r.spend||0)/v)*100)} size="small" status={(r.spend||0)/v>0.9?'exception':'normal'} style={{ width:100 }} />:<Text style={{ color:'#7B9CC4' }}>—</Text> },
    { title:'vs Last Mo', dataIndex:'change_pct', render:(v:number)=>v!=null?<Text style={{ color:v>0?'#EF4444':'#10B981',fontFamily:'monospace',fontSize:12 }}>{v>0?<ArrowUpOutlined/>:<ArrowDownOutlined/>}{Math.abs(v)}%</Text>:<Text style={{ color:'#7B9CC4' }}>—</Text> },
  ];

  const savingsCols = [
    { title:'Resource',      dataIndex:'resource',     render:(v:string)=><Text style={{ fontFamily:'monospace',fontSize:11,color:'#E8F0FE' }}>{v}</Text> },
    { title:'Cloud',         dataIndex:'cloud',         render:(v:string)=><Tag color={v==='aws'?'orange':v==='azure'?'blue':'green'}>{v?.toUpperCase()}</Tag> },
    { title:'Recommendation',dataIndex:'recommendation',render:(v:string)=><Text style={{ fontSize:12,color:'#C8D5EA' }}>{v}</Text> },
    { title:'Potential Save', dataIndex:'savings',       render:(v:number)=><Text style={{ fontFamily:'monospace',color:'#10B981',fontWeight:600 }}>${(v||0).toLocaleString()}/mo</Text> },
    { title:'Effort',         dataIndex:'effort',        render:(v:string)=><Tag color={v==='low'?'success':v==='medium'?'warning':'error'}>{(v||'low').toUpperCase()}</Tag> },
  ];

  const tabItems = [
    { key:'cloud',   label:'By Cloud',       children:<Table dataSource={byCloud}   columns={spendCols} rowKey={(r:any,i:any)=>`c${i}`} size="small" pagination={false} /> },
    { key:'project', label:'By Project',     children:<Table dataSource={byProject} columns={spendCols} rowKey={(r:any,i:any)=>`p${i}`} size="small" pagination={false} /> },
    { key:'env',     label:'By Environment', children:<Table dataSource={byEnv}     columns={spendCols} rowKey={(r:any,i:any)=>`e${i}`} size="small" pagination={false} /> },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>FinOps Dashboard</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>Cost by cloud · project · environment · optimisation opportunities</Text>
        </div>
        <Space>
          <Select value={period} onChange={setPeriod} style={{ width:120 }}
            options={[{value:'month',label:'This Month'},{value:'quarter',label:'This Quarter'},{value:'year',label:'This Year'}]} />
          <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
        </Space>
      </div>

      {/* KPI cards */}
      <Row gutter={16} style={{ marginBottom:24 }}>
        <Col xs={24} sm={6}>
          <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:16 }}>
            <Text style={{ fontSize:10,color:'#7B9CC4',fontFamily:'monospace',display:'block' }}>TOTAL MTD SPEND</Text>
            <Text style={{ fontSize:32,fontWeight:700,color:'#10B981',fontFamily:'monospace' }}>
              ${(summary?.total_spend||48200).toLocaleString()}
            </Text>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:16 }}>
            <Text style={{ fontSize:10,color:'#7B9CC4',fontFamily:'monospace',display:'block' }}>BUDGET UTILISATION</Text>
            <Text style={{ fontSize:32,fontWeight:700,color:budgetPct>90?'#EF4444':budgetPct>75?'#F59E0B':'#0066FF',fontFamily:'monospace' }}>
              {budgetPct}%
            </Text>
            <Progress percent={budgetPct} strokeColor={budgetPct>90?'#EF4444':budgetPct>75?'#F59E0B':'#0066FF'} trailColor='#1A2845' showInfo={false} size="small" />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:16 }}>
            <Text style={{ fontSize:10,color:'#7B9CC4',fontFamily:'monospace',display:'block' }}>SAVINGS OPPORTUNITIES</Text>
            <Text style={{ fontSize:32,fontWeight:700,color:'#F59E0B',fontFamily:'monospace' }}>
              ${(summary?.savings_opportunities||8400).toLocaleString()}
            </Text>
            <Text style={{ fontSize:10,color:'#7B9CC4',fontFamily:'monospace' }}>{savings.length} recommendations</Text>
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:16 }}>
            <Text style={{ fontSize:10,color:'#7B9CC4',fontFamily:'monospace',display:'block' }}>FORECAST (EOM)</Text>
            <Text style={{ fontSize:32,fontWeight:700,color:'#8B5CF6',fontFamily:'monospace' }}>
              ${(summary?.forecast_eom||62000).toLocaleString()}
            </Text>
            <Text style={{ fontSize:10,color:'#7B9CC4',fontFamily:'monospace' }}>vs ${(summary?.budget||60000).toLocaleString()} budget</Text>
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} lg={16}>
          <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>SPEND BREAKDOWN</Text>}
            style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
            <Tabs items={tabItems} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>COST OPTIMISATION OPPORTUNITIES</Text>}
            style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
            <Space direction="vertical" style={{ width:'100%' }} size={8}>
              {(savings.length > 0 ? savings : [
                { resource:'ec2-prod-web-01', cloud:'aws', recommendation:'Right-size from m5.2xlarge to m5.xlarge (low CPU util)', savings:420, effort:'low' },
                { resource:'rds-prod-primary',cloud:'aws', recommendation:'Reserved instance (1yr) saves 40% over on-demand',       savings:840, effort:'low' },
                { resource:'gcp-gke-dev',     cloud:'gcp', recommendation:'Shut down dev cluster outside working hours',             savings:380, effort:'medium' },
                { resource:'azure-vm-test',   cloud:'azure',recommendation:'Delete unused test VM (0% utilisation, 47 days)',        savings:180, effort:'low' },
              ]).slice(0,5).map((s:any,i:number) => (
                <div key={i} style={{ padding:'8px 10px', background:'#111C30', borderRadius:4, border:'1px solid #1A2845' }}>
                  <div style={{ display:'flex', justifyContent:'space-between' }}>
                    <Text style={{ fontFamily:'monospace', fontSize:11, color:'#C8D5EA' }}>{s.resource}</Text>
                    <Text style={{ fontFamily:'monospace', fontSize:11, color:'#10B981', fontWeight:700 }}>${s.savings}/mo</Text>
                  </div>
                  <Text style={{ fontSize:11, color:'#7B9CC4', display:'block', marginTop:2 }}>{s.recommendation}</Text>
                  <Tag color={s.effort==='low'?'success':s.effort==='medium'?'warning':'error'} style={{ fontSize:9, marginTop:4 }}>{s.effort?.toUpperCase()} EFFORT</Tag>
                </div>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>

      <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>ALL COST OPTIMISATION RECOMMENDATIONS</Text>}
        style={{ background:'#0D1525', border:'1px solid #1A2845', marginTop:16 }}>
        <Table dataSource={savings} columns={savingsCols} rowKey={(r:any,i:any)=>`s${i}`} loading={loading} size="middle" pagination={{ pageSize:15 }} />
      </Card>
    </div>
  );
}
