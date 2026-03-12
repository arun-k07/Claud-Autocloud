import React, { useEffect } from 'react';
import { Card, Table, Tag, Button, Space, Typography, Popconfirm, message, Badge } from 'antd';
import { PlusOutlined, PlayCircleOutlined, DeleteOutlined, ReloadOutlined, SettingOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchConnections, testConnection, deleteConnection } from '../../store/slices/cloudConnectionsSlice';

const { Title, Text } = Typography;

export default function CloudConnectionsPage() {
  const dispatch  = useAppDispatch();
  const navigate  = useNavigate();
  const { items, status } = useAppSelector(s => s.cloudConnections);

  useEffect(() => { dispatch(fetchConnections()); }, [dispatch]);

  const handleTest = async (id: string) => {
    const r = await dispatch(testConnection(id));
    if (testConnection.fulfilled.match(r)) {
      message.success(r.payload?.message || 'Connection OK');
    } else {
      message.error('Connection test failed');
    }
  };

  const handleDelete = async (id: string) => {
    const r = await dispatch(deleteConnection(id));
    if (deleteConnection.fulfilled.match(r)) message.success('Removed');
    else message.error('Delete failed');
  };

  const columns = [
    { title: 'Name',      dataIndex: 'name',     render: (v: string) => <Text style={{ fontFamily: 'monospace', color: '#E8F0FE', fontWeight: 600 }}>{v}</Text> },
    { title: 'Cloud',     dataIndex: 'provider', render: (v: string) => <Tag color={v==='aws'?'orange':v==='azure'?'blue':'green'}>{v?.toUpperCase()}</Tag> },
    { title: 'Account',   dataIndex: 'account_id', render: (v: string) => <Text style={{ fontFamily: 'monospace', fontSize: 11, color: '#7B9CC4' }}>{v || '—'}</Text> },
    { title: 'Region',    dataIndex: 'region',   render: (v: string) => <Text style={{ fontFamily: 'monospace', fontSize: 11, color: '#7B9CC4' }}>{v || '—'}</Text> },
    { title: 'Status',    dataIndex: 'status',   render: (v: string) => (
      <Badge status={v==='connected'?'success':v==='error'?'error':'processing'}
             text={<Text style={{ fontFamily:'monospace', fontSize:11, color: v==='connected'?'#10B981':v==='error'?'#EF4444':'#F59E0B' }}>{v?.toUpperCase()}</Text>} />
    )},
    { title: 'Last Tested', dataIndex: 'last_tested_at', render: (v: string) => <Text style={{ fontFamily:'monospace',fontSize:11,color:'#7B9CC4' }}>{v ? new Date(v).toLocaleString() : 'Never'}</Text> },
    { title: 'Actions',   key: 'a', render: (_: any, r: any) => (
      <Space>
        <Button size="small" icon={<PlayCircleOutlined />} onClick={() => handleTest(r.id)}>Test</Button>
        <Button size="small" icon={<SettingOutlined />} onClick={() => navigate(`/settings/cloud-connections/${r.id}`)}>Details</Button>
        <Popconfirm title="Remove this connection?" onConfirm={() => handleDelete(r.id)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Cloud Connections</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>OIDC / Workload Identity — no long-lived credentials stored</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => dispatch(fetchConnections())} loading={status==='loading'}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/settings/cloud-connections/new')}>Add Connection</Button>
        </Space>
      </div>
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={items} columns={columns} rowKey="id" loading={status==='loading'} pagination={{ pageSize:20 }} />
      </Card>
    </div>
  );
}
