import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Button, Typography, Form, Input, Tag, Space, Switch, Popconfirm, message, Tabs } from 'antd';
import { PlusOutlined, PlayCircleOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchIntegrations, createIntegration, removeIntegration, testIntegration, toggleIntegration } from '../../store/slices/integrationsSlice';
import type { IntegrationCategory } from '../../types/api.types';

const { Title, Text } = Typography;

const TOOL_CATALOG: { category: IntegrationCategory; label: string; tools: string[] }[] = [
  { category:'sast',               label:'SAST — Static Analysis',         tools:['SonarQube','Snyk','Checkmarx','Semgrep'] },
  { category:'dast',               label:'DAST — Dynamic Analysis',        tools:['OWASP ZAP','Burp Suite Enterprise','StackHawk'] },
  { category:'vulnerability',      label:'Vulnerability Management',        tools:['Prisma Cloud','Wiz','Aqua Security','Lacework'] },
  { category:'terraform_security', label:'Terraform Security',             tools:['tfsec','Checkov','KICS','Terrascan'] },
];

function AddToolForm({ category, tool, onAdd }: { category: IntegrationCategory; tool: string; onAdd: () => void }) {
  const dispatch = useAppDispatch();
  const [form]   = Form.useForm();
  const [open, setOpen]   = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async (vals: any) => {
    setSaving(true);
    const r = await dispatch(createIntegration({ name:`${tool} Integration`, tool, category, url: vals.url, credentials: { api_key: vals.api_key, org_id: vals.org_id || '' } }));
    if (createIntegration.fulfilled.match(r)) {
      message.success(`${tool} connected`); form.resetFields(); setOpen(false); onAdd();
    } else message.error('Failed to connect');
    setSaving(false);
  };

  if (!open) return <Button size="small" icon={<PlusOutlined />} onClick={() => setOpen(true)}>Connect</Button>;

  return (
    <Form form={form} layout="inline" onFinish={handleSave} style={{ marginTop:8 }}>
      <Form.Item name="url" rules={[{required:true}]}><Input placeholder="https://instance.url" style={{ width:220, fontFamily:'monospace', fontSize:11 }} /></Form.Item>
      <Form.Item name="api_key" rules={[{required:true}]}><Input.Password placeholder="API Key / Token" style={{ width:180, fontFamily:'monospace', fontSize:11 }} /></Form.Item>
      <Form.Item name="org_id"><Input placeholder="Org/Project ID" style={{ width:140, fontFamily:'monospace', fontSize:11 }} /></Form.Item>
      <Button type="primary" htmlType="submit" size="small" loading={saving}>Save</Button>
      <Button size="small" onClick={() => setOpen(false)}>Cancel</Button>
    </Form>
  );
}

export default function SecurityToolsPage() {
  const dispatch  = useAppDispatch();
  const { integrations, status, testResults } = useAppSelector(s => s.integrations);

  useEffect(() => { dispatch(fetchIntegrations()); }, [dispatch]);

  const reload = () => dispatch(fetchIntegrations());

  const handleTest   = async (id: string) => { const r=await dispatch(testIntegration(id)); if(testIntegration.fulfilled.match(r)) message.success((r.payload as any)?.message||'OK'); else message.error('Failed'); };
  const handleToggle = async (id: string, e: boolean) => { await dispatch(toggleIntegration({id,enable:e})); };
  const handleDelete = async (id: string) => { await dispatch(removeIntegration(id)); message.success('Removed'); };

  const securityCats = TOOL_CATALOG.map(c => c.category as string);
  const allSecurityIntegrations = integrations.filter(i => securityCats.includes(i.category));

  const tabItems = TOOL_CATALOG.map(cat => ({
    key: cat.category,
    label: <span style={{ fontFamily:'monospace', fontSize:11 }}>{cat.label}</span>,
    children: (
      <div style={{ paddingTop:12 }}>
        {/* Catalogue — available tools */}
        <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:10, display:'block', marginBottom:8 }}>AVAILABLE TOOLS</Text>
        <Row gutter={[8,8]} style={{ marginBottom:16 }}>
          {cat.tools.map(tool => {
            const existing = integrations.find(i => i.tool === tool);
            return (
              <Col key={tool}>
                <Card size="small" style={{ background:'#111C30', border:'1px solid #1A2845', minWidth:180 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: existing ? 8 : 4 }}>
                    <Text style={{ color:'#E8F0FE', fontWeight:600, fontSize:12 }}>{tool}</Text>
                    {existing
                      ? <Tag color={existing.status==='connected'?'success':existing.status==='error'?'error':'default'} style={{ fontSize:10 }}>
                          {existing.status?.toUpperCase()||'NOT TESTED'}
                        </Tag>
                      : <Tag style={{ fontSize:10 }}>NOT CONFIGURED</Tag>
                    }
                  </div>
                  {existing ? (
                    <Space size={4} wrap>
                      <Switch checked={existing.enabled} onChange={e => handleToggle(existing.id,e)} size="small" />
                      <Button size="small" icon={<PlayCircleOutlined />} onClick={() => handleTest(existing.id)}>Test</Button>
                      <Popconfirm title="Remove?" onConfirm={() => handleDelete(existing.id)}>
                        <Button size="small" danger icon={<DeleteOutlined />} />
                      </Popconfirm>
                    </Space>
                  ) : (
                    <AddToolForm category={cat.category} tool={tool} onAdd={reload} />
                  )}
                  {existing && testResults[existing.id] && (
                    <Tag color={testResults[existing.id].success?'success':'error'} style={{ marginTop:6, fontSize:10, display:'block' }}>
                      {testResults[existing.id].success ? '✓ Last test: PASS' : '✗ Last test: FAIL'}
                    </Tag>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>
    ),
  }));

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Security Tools</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>SAST · DAST · Vulnerability Management · Terraform Security</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={reload} loading={status==='loading'}>Refresh</Button>
      </div>

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Tabs items={tabItems} />
      </Card>
    </div>
  );
}
