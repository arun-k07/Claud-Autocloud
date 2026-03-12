import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Button, Table, Tag, Typography, Space, Switch, Select, TimePicker, Popconfirm, Alert, Divider, Row, Col, message, Badge } from 'antd';
import { PlusOutlined, DeleteOutlined, MailOutlined, PlayCircleOutlined, ReloadOutlined, DownloadOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchConfig, saveConfig, fetchRecipients, addRecipient, removeRecipient, sendTestEmail, generateReport, fetchReports } from '../../store/slices/notificationsSlice';

const { Title, Text } = Typography;

export default function NotificationsPage() {
  const dispatch  = useAppDispatch();
  const { config, recipients, reports, testResult, status } = useAppSelector(s => s.notifications);
  const [cfgForm]     = Form.useForm();
  const [recipForm]   = Form.useForm();
  const [saving, setSaving]       = useState(false);
  const [testing, setTesting]     = useState(false);
  const [reporting, setReporting] = useState(false);
  const [showAddRecip, setShowAddRecip] = useState(false);

  useEffect(() => {
    dispatch(fetchConfig());
    dispatch(fetchRecipients());
    dispatch(fetchReports());
  }, [dispatch]);

  useEffect(() => {
    if (config) cfgForm.setFieldsValue({
      smtp_host: config.smtp_host, smtp_port: config.smtp_port,
      smtp_user: config.smtp_user, from_address: config.from_address,
      daily_report_enabled: config.daily_report_enabled,
    });
  }, [config]);

  const handleSaveConfig = async (vals: any) => {
    setSaving(true);
    const r = await dispatch(saveConfig(vals));
    if (saveConfig.fulfilled.match(r)) message.success('Email configuration saved');
    else message.error('Save failed');
    setSaving(false);
  };

  const handleAddRecipient = async (vals: any) => {
    const r = await dispatch(addRecipient(vals));
    if (addRecipient.fulfilled.match(r)) { message.success('Recipient added'); recipForm.resetFields(); setShowAddRecip(false); }
    else message.error('Failed');
  };

  const handleRemoveRecipient = async (id: string) => {
    const r = await dispatch(removeRecipient(id));
    if (removeRecipient.fulfilled.match(r)) message.success('Removed');
  };

  const handleTest = async () => {
    const email = config?.smtp_user || '';
    setTesting(true);
    const r = await dispatch(sendTestEmail(email));
    if (sendTestEmail.fulfilled.match(r)) message.success('Test email sent');
    else message.error('Test failed — check SMTP configuration');
    setTesting(false);
  };

  const handleGenerateReport = async () => {
    setReporting(true);
    const r = await dispatch(generateReport());
    if (generateReport.fulfilled.match(r)) {
      message.success('Report generated and sent to all recipients');
      dispatch(fetchReports());
    } else message.error('Report generation failed');
    setReporting(false);
  };

  const recipientColumns = [
    { title:'Name',  dataIndex:'name',  render:(v:string)=><Text style={{ color:'#E8F0FE' }}>{v}</Text> },
    { title:'Email', dataIndex:'email', render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:12, color:'#7B9CC4' }}>{v}</Text> },
    { title:'Alerts',         dataIndex:'alerts_enabled',          render:(v:boolean)=><Badge status={v?'success':'default'} text={v?'On':'Off'} /> },
    { title:'Daily Report',   dataIndex:'daily_report',            render:(v:boolean)=><Badge status={v?'success':'default'} text={v?'On':'Off'} /> },
    { title:'Remove', key:'a', render:(_:any,r:any)=>(
      <Popconfirm title="Remove recipient?" onConfirm={()=>handleRemoveRecipient(r.id)}>
        <Button size="small" danger icon={<DeleteOutlined/>} />
      </Popconfirm>
    )},
  ];

  const reportColumns = [
    { title:'Generated',    dataIndex:'generated_at',  render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4' }}>{v?new Date(v).toLocaleString():'—'}</Text> },
    { title:'Type',         dataIndex:'report_type',   render:(v:string)=><Tag>{v?.toUpperCase()||'DAILY'}</Tag> },
    { title:'Status',       dataIndex:'status',        render:(v:string)=><Tag color={v==='sent'?'success':v==='failed'?'error':'warning'}>{v?.toUpperCase()||'SENT'}</Tag> },
    { title:'Recipients',   dataIndex:'recipient_count',render:(v:number)=><Text style={{ fontFamily:'monospace', fontSize:12 }}>{v||0}</Text> },
    { title:'Download',     dataIndex:'download_url',  render:(v:string)=>v?<Button size="small" icon={<DownloadOutlined/>} href={v} target="_blank">PDF</Button>:'—' },
  ];

  return (
    <div>
      <Title level={3} style={{ color:'#E8F0FE', marginBottom:24 }}>Email Notifications & Reports</Title>

      {testResult && (
        <Alert type={testResult.success?'success':'error'} message={testResult.message} showIcon closable style={{ marginBottom:16 }} />
      )}

      {/* SMTP Config */}
      <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>SMTP CONFIGURATION</Text>}
        style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
        <Form form={cfgForm} layout="vertical" onFinish={handleSaveConfig}>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item name="smtp_host" label="SMTP Host" rules={[{required:true}]}>
                <Input placeholder="smtp.company.com" style={{ fontFamily:'monospace' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={4}>
              <Form.Item name="smtp_port" label="Port" initialValue={587}>
                <Input type="number" style={{ fontFamily:'monospace' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="smtp_user" label="SMTP Username">
                <Input placeholder="noreply@company.com" style={{ fontFamily:'monospace' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="smtp_password" label="SMTP Password">
                <Input.Password placeholder="••••••••" style={{ fontFamily:'monospace' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="from_address" label="From Address" rules={[{required:true,type:'email'}]}>
                <Input placeholder="cloudplatform@company.com" style={{ fontFamily:'monospace' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="daily_report_enabled" label="Daily Reports" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
          <Space>
            <Button type="primary" htmlType="submit" icon={<MailOutlined/>} loading={saving}>Save Configuration</Button>
            <Button icon={<PlayCircleOutlined/>} onClick={handleTest} loading={testing}>Send Test Email</Button>
          </Space>
        </Form>
      </Card>

      {/* Recipients */}
      <Card title={<Space>
          <Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>EMAIL RECIPIENTS</Text>
          <Button size="small" type="primary" icon={<PlusOutlined/>} onClick={()=>setShowAddRecip(v=>!v)}>Add Recipient</Button>
        </Space>}
        style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>

        {showAddRecip && (
          <Form form={recipForm} layout="inline" onFinish={handleAddRecipient} style={{ marginBottom:16 }}>
            <Form.Item name="name" rules={[{required:true}]}><Input placeholder="Full Name" style={{ width:180 }} /></Form.Item>
            <Form.Item name="email" rules={[{required:true,type:'email'}]}><Input placeholder="email@company.com" style={{ width:220, fontFamily:'monospace' }} /></Form.Item>
            <Form.Item name="alerts_enabled" valuePropName="checked" initialValue={true}><Switch checkedChildren="Alerts" unCheckedChildren="Alerts" /></Form.Item>
            <Form.Item name="daily_report" valuePropName="checked" initialValue={true}><Switch checkedChildren="Daily" unCheckedChildren="Daily" /></Form.Item>
            <Button type="primary" htmlType="submit" size="small">Add</Button>
            <Button size="small" onClick={()=>setShowAddRecip(false)}>Cancel</Button>
          </Form>
        )}

        <Table dataSource={recipients} columns={recipientColumns} rowKey="id" size="small" pagination={false}
          locale={{ emptyText:<Text style={{color:'#3D5A80',fontFamily:'monospace',fontSize:11}}>No recipients configured</Text> }} />
      </Card>

      {/* Report Actions */}
      <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>DAILY REPORT CONTENTS & GENERATION</Text>}
        style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
        <Space direction="vertical" style={{ width:'100%' }} size={8}>
          <Text style={{ color:'#7B9CC4', fontSize:12 }}>The daily report includes:</Text>
          {[
            '• Infrastructure resources summary (created, modified, deleted)',
            '• Cloud cost summary by provider, project and environment',
            '• Security findings (new, resolved, open)',
            '• Compliance issues and framework scores',
            '• Resources missing mandatory tags',
            '• Resources not registered in CMDB',
          ].map(s=>(
            <Text key={s} style={{ fontFamily:'monospace', fontSize:12, color:'#C8D5EA' }}>{s}</Text>
          ))}
          <Divider style={{ borderColor:'#1A2845', margin:'12px 0' }} />
          <Button type="primary" icon={<MailOutlined/>} onClick={handleGenerateReport} loading={reporting}>
            Generate & Send Report Now
          </Button>
        </Space>
      </Card>

      {/* Report history */}
      <Card title={<Space>
          <Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>REPORT HISTORY</Text>
          <Button size="small" icon={<ReloadOutlined/>} onClick={()=>dispatch(fetchReports())}>Refresh</Button>
        </Space>}
        style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={reports} columns={reportColumns} rowKey={(r:any,i:any)=>`r${i}`} size="small" pagination={{ pageSize:10 }}
          locale={{ emptyText:<Text style={{color:'#3D5A80',fontFamily:'monospace',fontSize:11}}>No reports generated yet</Text> }} />
      </Card>
    </div>
  );
}
