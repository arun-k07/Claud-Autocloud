import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Space, Typography, Form, Input, Select, Divider, Popconfirm, message, Modal, Badge } from 'antd';
import { PlusOutlined, PlayCircleOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchScmConnections, createScmConnection, removeScmConnection, testScmConnection } from '../../store/slices/integrationsSlice';

const { Title, Text } = Typography;

const SCM_PROVIDERS = [
  { value: 'github',      label: 'GitHub' },
  { value: 'gitlab',      label: 'GitLab' },
  { value: 'bitbucket',   label: 'Bitbucket' },
  { value: 'azure_devops',label: 'Azure DevOps' },
  { value: 'generic_git', label: 'Generic Git (SSH/HTTPS)' },
];

export default function ScmPage() {
  const dispatch  = useAppDispatch();
  const { scmConnections, status, testResults } = useAppSelector(s => s.integrations);
  const [form]        = Form.useForm();
  const [showForm, setShowForm]   = useState(false);
  const [adding, setAdding]       = useState(false);

  useEffect(() => { dispatch(fetchScmConnections()); }, [dispatch]);

  const handleAdd = async (vals: any) => {
    setAdding(true);
    const r = await dispatch(createScmConnection(vals));
    if (createScmConnection.fulfilled.match(r)) {
      message.success('SCM connection added');
      form.resetFields();
      setShowForm(false);
    } else {
      message.error('Failed to add connection');
    }
    setAdding(false);
  };

  const handleTest = async (id: string) => {
    const r = await dispatch(testScmConnection(id));
    if (testScmConnection.fulfilled.match(r)) message.success((r.payload as any)?.message || 'Connection OK');
    else message.error('Connection test failed');
  };

  const handleDelete = async (id: string) => {
    const r = await dispatch(removeScmConnection(id));
    if (removeScmConnection.fulfilled.match(r)) message.success('Removed');
  };

  const columns = [
    { title: 'Name',     dataIndex: 'name',     render: (v:string) => <Text style={{ fontFamily:'monospace',color:'#E8F0FE',fontWeight:600 }}>{v}</Text> },
    { title: 'Provider', dataIndex: 'provider', render: (v:string) => <Tag style={{ fontFamily:'monospace',fontSize:11 }}>{v?.replace('_',' ').toUpperCase()}</Tag> },
    { title: 'URL',      dataIndex: 'url',      render: (v:string) => <Text style={{ fontFamily:'monospace',fontSize:11,color:'#7B9CC4' }}>{v}</Text> },
    { title: 'Namespace',dataIndex: 'default_namespace', render: (v:string) => <Text style={{ fontFamily:'monospace',fontSize:11,color:'#7B9CC4' }}>{v||'—'}</Text> },
    { title: 'Status',   dataIndex: 'status',   render: (v:string) => <Badge status={v==='connected'?'success':v==='error'?'error':'default'} text={<Text style={{ fontFamily:'monospace',fontSize:11 }}>{v?.toUpperCase()||'NOT TESTED'}</Text>} /> },
    { title: 'Actions',  key: 'a', render: (_:any, r:any) => (
      <Space>
        <Button size="small" icon={<PlayCircleOutlined />} onClick={() => handleTest(r.id)}>Test</Button>
        <Popconfirm title="Remove this SCM connection?" onConfirm={() => handleDelete(r.id)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>SCM Integrations</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>GitHub · GitLab · Bitbucket · Azure DevOps · Generic Git</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => dispatch(fetchScmConnections())} loading={status==='loading'}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowForm(true)}>Add SCM Connection</Button>
        </Space>
      </div>

      {/* Inline add form */}
      {showForm && (
        <Card style={{ background:'#0D1525', border:'1px solid #0066FF', marginBottom:16 }}>
          <Text style={{ color:'#E8F0FE', fontWeight:600, display:'block', marginBottom:16 }}>New SCM Connection</Text>
          <Form form={form} layout="vertical" onFinish={handleAdd}>
            <Space style={{ width:'100%', flexWrap:'wrap' }} size={12}>
              <Form.Item name="name" label="Connection Name" rules={[{required:true}]} style={{ width:200, margin:0 }}>
                <Input placeholder="my-gitlab" style={{ fontFamily:'monospace' }} />
              </Form.Item>
              <Form.Item name="provider" label="Provider" rules={[{required:true}]} style={{ width:180, margin:0 }}>
                <Select options={SCM_PROVIDERS} />
              </Form.Item>
              <Form.Item name="url" label="Server URL" rules={[{required:true}]} style={{ width:280, margin:0 }}>
                <Input placeholder="https://gitlab.com" style={{ fontFamily:'monospace' }} />
              </Form.Item>
              <Form.Item name="token" label="Access Token" rules={[{required:true}]} style={{ width:280, margin:0 }}>
                <Input.Password placeholder="glpat-xxxxxxxxxxxx" style={{ fontFamily:'monospace' }} />
              </Form.Item>
              <Form.Item name="default_namespace" label="Default Group/Org" style={{ width:200, margin:0 }}>
                <Input placeholder="cloudplatform-iac" style={{ fontFamily:'monospace' }} />
              </Form.Item>
            </Space>
            <div style={{ display:'flex', gap:8, marginTop:16 }}>
              <Button type="primary" htmlType="submit" loading={adding}>Save Connection</Button>
              <Button onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </Form>
        </Card>
      )}

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={scmConnections} columns={columns} rowKey="id" loading={status==='loading'} pagination={{ pageSize:20 }} />
      </Card>
    </div>
  );
}
