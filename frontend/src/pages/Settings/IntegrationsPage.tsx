import React, { useEffect } from 'react';
import { Card, Row, Col, Button, Tag, Typography, Space, Switch, Popconfirm, message, Badge } from 'antd';
import { PlusOutlined, PlayCircleOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchIntegrations, testIntegration, toggleIntegration, removeIntegration } from '../../store/slices/integrationsSlice';

const { Title, Text } = Typography;

const CATEGORY_LABELS: Record<string, string> = {
  scm: 'Source Control (SCM)', itsm: 'ITSM', sast: 'SAST Security',
  dast: 'DAST Security', vulnerability: 'Vulnerability', terraform_security: 'Terraform Security',
};

const CATEGORY_ORDER = ['scm','itsm','sast','dast','vulnerability','terraform_security'];

export default function IntegrationsPage() {
  const dispatch  = useAppDispatch();
  const navigate  = useNavigate();
  const { integrations, status, testResults } = useAppSelector(s => s.integrations);

  useEffect(() => { dispatch(fetchIntegrations()); }, [dispatch]);

  const handleTest   = async (id: string) => {
    const r = await dispatch(testIntegration(id));
    if (testIntegration.fulfilled.match(r)) {
      message.success((r.payload as any)?.message || 'Test passed');
    } else message.error('Test failed');
  };

  const handleToggle = async (id: string, checked: boolean) => {
    await dispatch(toggleIntegration({ id, enable: checked }));
    message.success(checked ? 'Enabled' : 'Disabled');
  };

  const handleDelete = async (id: string) => {
    const r = await dispatch(removeIntegration(id));
    if (removeIntegration.fulfilled.match(r)) message.success('Removed');
  };

  const grouped = CATEGORY_ORDER.reduce((acc, cat) => {
    acc[cat] = integrations.filter(i => i.category === cat);
    return acc;
  }, {} as Record<string, typeof integrations>);

  // Show empty category placeholders for quick linking
  const CAT_LINKS: Record<string, { route: string; label: string }> = {
    scm:                 { route: '/settings/integrations/scm',       label: 'Manage SCM →' },
    itsm:                { route: '/settings/integrations/servicenow', label: 'Configure ServiceNow →' },
    sast:                { route: '/settings/integrations/security',   label: 'Add Security Tools →' },
    dast:                { route: '/settings/integrations/security',   label: 'Add DAST Tools →' },
    vulnerability:       { route: '/settings/integrations/security',   label: 'Add Vuln Tools →' },
    terraform_security:  { route: '/settings/integrations/security',   label: 'Add Terraform Security →' },
  };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>All Integrations</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>Connect your enterprise toolchain</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => dispatch(fetchIntegrations())} loading={status==='loading'}>Refresh</Button>
      </div>

      {CATEGORY_ORDER.map(cat => (
        <Card key={cat}
          title={<Text style={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>{CATEGORY_LABELS[cat]}</Text>}
          extra={<Button size="small" onClick={() => navigate(CAT_LINKS[cat].route)}>{CAT_LINKS[cat].label}</Button>}
          style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom: 16 }}>
          {grouped[cat].length === 0 ? (
            <Text style={{ color:'#3D5A80', fontFamily:'monospace', fontSize:11 }}>No {CATEGORY_LABELS[cat]} integrations configured yet.</Text>
          ) : (
            <Row gutter={[12,12]}>
              {grouped[cat].map(i => (
                <Col xs={24} sm={12} lg={8} key={i.id}>
                  <Card size="small" style={{ background:'#111C30', border:'1px solid #1A2845' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                      <div>
                        <Text style={{ color:'#E8F0FE', fontWeight:600, display:'block' }}>{i.name}</Text>
                        <Text style={{ color:'#7B9CC4', fontSize:11, fontFamily:'monospace' }}>{i.tool}</Text>
                        {i.url && <Text style={{ color:'#3D5A80', fontSize:10, fontFamily:'monospace', display:'block' }}>{i.url}</Text>}
                      </div>
                      <Badge status={i.status==='connected'?'success':i.status==='error'?'error':'default'} />
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:12 }}>
                      <Switch checked={i.enabled} onChange={checked => handleToggle(i.id, checked)} size="small" />
                      <Space size={4}>
                        <Button size="small" icon={<PlayCircleOutlined />} onClick={() => handleTest(i.id)}>Test</Button>
                        <Popconfirm title="Remove?" onConfirm={() => handleDelete(i.id)}>
                          <Button size="small" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                      </Space>
                    </div>
                    {testResults[i.id] && (
                      <Tag color={testResults[i.id].success?'success':'error'} style={{ marginTop:8, fontSize:10 }}>
                        {testResults[i.id].success?'✓ Connected':'✗ Failed'}
                      </Tag>
                    )}
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Card>
      ))}
    </div>
  );
}
