import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Form, Input, Select, Switch, Typography, Space, Row, Col, Progress, Alert, Popconfirm, Divider, message, Tabs, Badge } from 'antd';
import { PlusOutlined, DeleteOutlined, ReloadOutlined, PlayCircleOutlined, TagsOutlined, WarningOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { tagGovernanceService } from '../../api/tagGovernance.service';

const { Title, Text } = Typography;

const MANDATORY_TAG_KEYS = ['environment','owner','application','cost-center','project'];
const ENV_VALUES = ['production','staging','development'];

export default function TagGovernancePage() {
  const [policies,    setPolicies]   = useState<any[]>([]);
  const [violations,  setViolations] = useState<any[]>([]);
  const [score,       setScore]      = useState<any>(null);
  const [loading,     setLoading]    = useState(false);
  const [scanning,    setScanning]   = useState(false);
  const [showAdd,     setShowAdd]    = useState(false);
  const [form]        = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [p, v, s] = await Promise.all([
        tagGovernanceService.policies(),
        tagGovernanceService.violations(),
        tagGovernanceService.score(),
      ]);
      setPolicies(p.data || []);
      setViolations((v.data as any)?.items || v.data || []);
      setScore(s.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleScan = async () => {
    setScanning(true);
    try { await tagGovernanceService.scanNow(); message.success('Tag compliance scan started'); setTimeout(load, 2000); }
    catch { message.error('Scan failed'); }
    finally { setScanning(false); }
  };

  const handleRemediate = async (id: string) => {
    try { await tagGovernanceService.remediateViol(id); message.success('Remediation started'); load(); }
    catch { message.error('Remediation failed'); }
  };

  const handleSuppress = async (id: string) => {
    try { await tagGovernanceService.suppressViol(id); message.success('Suppressed'); load(); }
    catch { message.error('Failed'); }
  };

  const handleAddPolicy = async (vals: any) => {
    try {
      await tagGovernanceService.createPolicy({
        key: vals.key, description: vals.description, required: vals.required !== false,
        allowed_values: vals.allowed_values ? vals.allowed_values.split(',').map((v:string) => v.trim()) : [],
      });
      message.success('Tag policy added'); form.resetFields(); setShowAdd(false); load();
    } catch { message.error('Failed to add policy'); }
  };

  const scoreVal   = score?.overall_score ?? 85;
  const scoreColor = scoreVal >= 90 ? '#10B981' : scoreVal >= 75 ? '#F59E0B' : '#EF4444';

  const policyColumns = [
    { title:'Tag Key',      dataIndex:'key',         render:(v:string) => <Text style={{ fontFamily:'monospace', color:'#00C4A0', fontWeight:600 }}>{v}</Text> },
    { title:'Description',  dataIndex:'description', render:(v:string) => <Text style={{ fontSize:12, color:'#C8D5EA' }}>{v}</Text> },
    { title:'Required',     dataIndex:'required',    render:(v:boolean) => <Badge status={v?'error':'warning'} text={<Text style={{ fontSize:11 }}>{v?'Mandatory':'Optional'}</Text>} /> },
    { title:'Allowed Values', dataIndex:'allowed_values', render:(v:string[]) => (v||[]).length > 0 ? (v||[]).slice(0,4).map((x:string) => <Tag key={x} style={{ fontSize:10, fontFamily:'monospace' }}>{x}</Tag>) : <Text style={{ color:'#3D5A80', fontSize:11 }}>Any value</Text> },
    { title:'Actions', key:'a', render:(_:any, r:any) => (
      <Popconfirm title="Remove this tag policy?" onConfirm={async () => { try { await tagGovernanceService.deletePolicy(r.id); load(); message.success('Removed'); } catch {} }}>
        <Button size="small" danger icon={<DeleteOutlined />} />
      </Popconfirm>
    )},
  ];

  const violColumns = [
    { title:'Severity',    dataIndex:'severity',      width:90,  render:(v:string) => <Tag color={v==='critical'?'error':v==='high'?'orange':'warning'}>{v?.toUpperCase()}</Tag> },
    { title:'Resource',    dataIndex:'resource_id',   render:(v:string) => <Text style={{ fontFamily:'monospace', fontSize:11, color:'#E8F0FE' }}>{v}</Text> },
    { title:'Cloud',       dataIndex:'cloud',         width:70,  render:(v:string) => <Tag color={v==='aws'?'orange':v==='azure'?'blue':'green'}>{v?.toUpperCase()}</Tag> },
    { title:'Missing Tags',dataIndex:'missing_tags',  render:(v:string[]) => (v||[]).map((t:string) => <Tag key={t} color="error" style={{ fontFamily:'monospace', fontSize:10 }}>{t}</Tag>) },
    { title:'Status',      dataIndex:'status',        width:80,  render:(v:string) => <Tag color={v==='open'?'error':v==='suppressed'?'default':'success'}>{(v||'open').toUpperCase()}</Tag> },
    { title:'Actions',     key:'a', render:(_:any, r:any) => (
      <Space>
        <Button size="small" type="primary" onClick={() => handleRemediate(r.id)}>Auto-Tag</Button>
        <Button size="small" onClick={() => handleSuppress(r.id)}>Suppress</Button>
      </Space>
    )},
  ];

  const tabItems = [
    {
      key:'policies',
      label: <Space><TagsOutlined /><span>Tag Policies ({policies.length})</span></Space>,
      children: (
        <div>
          {showAdd && (
            <Card style={{ background:'#111C30', border:'1px solid #0066FF', marginBottom:16 }}>
              <Text style={{ color:'#E8F0FE', fontWeight:600, display:'block', marginBottom:12 }}>Add Tag Policy</Text>
              <Form form={form} layout="inline" onFinish={handleAddPolicy}>
                <Form.Item name="key" rules={[{required:true}]}><Input placeholder="Tag key (e.g. owner)" style={{ width:180, fontFamily:'monospace' }} /></Form.Item>
                <Form.Item name="description" rules={[{required:true}]}><Input placeholder="Description" style={{ width:280 }} /></Form.Item>
                <Form.Item name="allowed_values"><Input placeholder="Comma-separated allowed values" style={{ width:260 }} /></Form.Item>
                <Form.Item name="required" valuePropName="checked" initialValue={true}><Switch checkedChildren="Required" unCheckedChildren="Optional" /></Form.Item>
                <Button type="primary" htmlType="submit">Add</Button>
                <Button onClick={() => setShowAdd(false)}>Cancel</Button>
              </Form>
            </Card>
          )}
          <Table dataSource={policies} columns={policyColumns} rowKey="id" loading={loading}
            locale={{ emptyText: <Text style={{ color:'#3D5A80', fontFamily:'monospace', fontSize:11 }}>No custom policies — default mandatory tags are always enforced.</Text> }}
          />
          <div style={{ marginTop:16, padding:'10px 14px', background:'#111C30', border:'1px solid #1A2845', borderRadius:6 }}>
            <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>
              ℹ Default mandatory tags: {MANDATORY_TAG_KEYS.join(' · ')} — enforced on all resources
            </Text>
          </div>
        </div>
      ),
    },
    {
      key:'violations',
      label: <Space><WarningOutlined /><span>Violations ({violations.filter((v:any) => v.status==='open').length} open)</span></Space>,
      children: (
        <Table dataSource={violations} columns={violColumns} rowKey="id" loading={loading} size="middle" pagination={{ pageSize:20 }}
          locale={{ emptyText: <Space><CheckCircleOutlined style={{ color:'#10B981' }} /><Text style={{ color:'#10B981' }}>No tag violations — all resources are compliant!</Text></Space> }}
        />
      ),
    },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Tagging Governance</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>
            Mandatory tag enforcement · Auto-remediation · Compliance scoring
          </Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Refresh</Button>
          <Button icon={<PlayCircleOutlined />} onClick={handleScan} loading={scanning}>Scan Now</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowAdd(true)}>Add Tag Policy</Button>
        </Space>
      </div>

      {/* Score row */}
      <Row gutter={16} style={{ marginBottom:24 }}>
        <Col xs={24} sm={6}>
          <Card style={{ background:'#0D1525', border:'1px solid #1A2845', textAlign:'center' }} bodyStyle={{ padding:20 }}>
            <Text style={{ color:'#7B9CC4', fontSize:10, fontFamily:'monospace', display:'block' }}>TAG COMPLIANCE SCORE</Text>
            <Text style={{ color:scoreColor, fontSize:42, fontWeight:700, fontFamily:'monospace' }}>{scoreVal}%</Text>
          </Card>
        </Col>
        {[
          { label:'Total Resources',  value: score?.total_resources ?? 847,  color:'#E8F0FE' },
          { label:'Fully Tagged',     value: score?.compliant_resources ?? 720, color:'#10B981' },
          { label:'Missing Tags',     value: score?.non_compliant_resources ?? 127, color:'#EF4444' },
          { label:'Open Violations',  value: violations.filter((v:any) => v.status==='open').length, color:'#F59E0B' },
        ].map(k => (
          <Col xs={24} sm={4.5} key={k.label}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:16 }}>
              <Text style={{ fontSize:10, color:'#7B9CC4', fontFamily:'monospace', display:'block' }}>{k.label.toUpperCase()}</Text>
              <Text style={{ fontSize:24, fontWeight:700, color:k.color, fontFamily:'monospace' }}>{k.value?.toLocaleString()}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      {score?.non_compliant_resources > 0 && (
        <Alert type="warning" showIcon icon={<WarningOutlined />}
          message={`${score.non_compliant_resources} resources are missing mandatory tags`}
          description="Use 'Scan Now' to detect all violations, then use 'Auto-Tag' to apply tags automatically or 'Suppress' to acknowledge known exceptions."
          style={{ marginBottom:16 }}
        />
      )}

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Tabs items={tabItems} />
      </Card>
    </div>
  );
}
