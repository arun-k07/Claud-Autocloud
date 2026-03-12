import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Button, Alert, Typography, Space, Table, Tag, Divider, message, Badge } from 'antd';
import { SaveOutlined, PlayCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchSnowConfig, saveSnowConfig, testSnowConfig } from '../../store/slices/integrationsSlice';
import { servicenowService } from '../../api/servicenow.service';

const { Title, Text, Paragraph } = Typography;

export default function ServiceNowPage() {
  const dispatch   = useAppDispatch();
  const { snowConfig, testResults } = useAppSelector(s => s.integrations);
  const [form]         = Form.useForm();
  const [saving, setSaving]  = useState(false);
  const [testing, setTesting]= useState(false);
  const [changes, setChanges]= useState<any[]>([]);
  const [loadingCh, setLoadingCh] = useState(false);

  useEffect(() => {
    dispatch(fetchSnowConfig());
    loadChanges();
  }, [dispatch]);

  useEffect(() => {
    if (snowConfig) {
      form.setFieldsValue({ instance_url: snowConfig.instance_url });
    }
  }, [snowConfig]);

  const loadChanges = async () => {
    setLoadingCh(true);
    try { const r = await servicenowService.listChanges(); setChanges(r.data||[]); } catch {} finally { setLoadingCh(false); }
  };

  const handleSave = async (vals: any) => {
    setSaving(true);
    const r = await dispatch(saveSnowConfig(vals));
    if (saveSnowConfig.fulfilled.match(r)) message.success('ServiceNow configuration saved');
    else message.error('Save failed');
    setSaving(false);
  };

  const handleTest = async () => {
    setTesting(true);
    const r = await dispatch(testSnowConfig());
    if (testSnowConfig.fulfilled.match(r)) {
      const payload = r.payload as any;
      message.success(payload?.message || 'Connection successful');
    } else {
      message.error('Connection test failed');
    }
    setTesting(false);
  };

  const snowTestResult = testResults['servicenow'];

  const chColumns = [
    { title:'Number',     dataIndex:'number',           render:(v:string)=><Text style={{fontFamily:'monospace',color:'#0066FF',fontWeight:600}}>{v}</Text> },
    { title:'Description',dataIndex:'short_description',render:(v:string)=><Text style={{fontSize:12,color:'#E8F0FE'}}>{v}</Text> },
    { title:'State',      dataIndex:'state',            render:(v:string)=><Tag>{v}</Tag> },
    { title:'Approval',   dataIndex:'approval',         render:(v:string)=><Tag color={v==='approved'?'success':v==='rejected'?'error':'warning'}>{v}</Tag> },
    { title:'Risk',       dataIndex:'risk',             render:(v:string)=><Tag color={v==='critical'?'error':v==='high'?'orange':'default'}>{v}</Tag> },
    { title:'Opened',     dataIndex:'opened_at',        render:(v:string)=>v?new Date(v).toLocaleDateString():'—' },
  ];

  return (
    <div>
      <Title level={3} style={{ color:'#E8F0FE', marginBottom:8 }}>ServiceNow Integration</Title>
      <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11, display:'block', marginBottom:24 }}>
        ITSM integration — change requests created automatically before every infrastructure deployment
      </Text>

      {snowTestResult && (
        <Alert
          type={snowTestResult.success ? 'success' : 'error'}
          message={snowTestResult.message || (snowTestResult.success ? 'Connection verified' : 'Connection failed')}
          showIcon closable style={{ marginBottom:16 }}
        />
      )}

      <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>OAUTH 2.0 CONFIGURATION</Text>}
        style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
        <Paragraph style={{ color:'#7B9CC4', fontSize:12, marginBottom:16 }}>
          Configure your ServiceNow OAuth 2.0 application. Create a new OAuth endpoint in ServiceNow:
          System OAuth → Application Registry → New → Create an OAuth API endpoint for external clients.
        </Paragraph>

        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Space style={{ width:'100%', flexWrap:'wrap' }} size={12}>
            <Form.Item name="instance_url" label="Instance URL" rules={[{required:true}]} style={{ width:320, margin:0 }}>
              <Input placeholder="https://yourinstance.service-now.com" style={{ fontFamily:'monospace' }} />
            </Form.Item>
            <Form.Item name="client_id" label="Client ID (OAuth)" rules={[{required:true}]} style={{ width:280, margin:0 }}>
              <Input placeholder="OAuth Client ID" style={{ fontFamily:'monospace' }} />
            </Form.Item>
            <Form.Item name="client_secret" label="Client Secret" rules={[{required:true}]} style={{ width:280, margin:0 }}>
              <Input.Password placeholder="OAuth Client Secret" style={{ fontFamily:'monospace' }} />
            </Form.Item>
            <Form.Item name="api_user" label="API User (itil role)" style={{ width:200, margin:0 }}>
              <Input placeholder="svc-cloudplatform" style={{ fontFamily:'monospace' }} />
            </Form.Item>
          </Space>

          <div style={{ display:'flex', gap:8, marginTop:16 }}>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>Save Configuration</Button>
            <Button icon={<PlayCircleOutlined />} onClick={handleTest} loading={testing}>Test Connection</Button>
          </div>
        </Form>

        {snowConfig && (
          <div style={{ marginTop:16, padding:'8px 12px', background:'#111C30', borderRadius:4, border:'1px solid #1A2845' }}>
            <Badge status="success" text={<Text style={{ fontFamily:'monospace', fontSize:11, color:'#10B981' }}>
              Configured: {snowConfig.instance_url} · Last tested: {snowConfig.last_tested_at ? new Date(snowConfig.last_tested_at).toLocaleString() : 'Never'}
            </Text>} />
          </div>
        )}
      </Card>

      <Card title={<Space>
          <Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>CHANGE REQUESTS</Text>
          <Button size="small" icon={<ReloadOutlined />} onClick={loadChanges} loading={loadingCh}>Refresh</Button>
        </Space>}
        style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={changes} columns={chColumns} rowKey="sys_id" loading={loadingCh}
          pagination={{ pageSize:20 }}
          locale={{ emptyText: <Text style={{color:'#3D5A80',fontFamily:'monospace',fontSize:11}}>No change requests yet — they are created automatically when you deploy infrastructure.</Text> }}
        />
      </Card>
    </div>
  );
}
