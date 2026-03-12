import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Tag, Button, Space, Typography, Alert, Spin, Popconfirm, message, Badge } from 'antd';
import { ArrowLeftOutlined, PlayCircleOutlined, DeleteOutlined } from '@ant-design/icons';
import { cloudConnectionsService } from '../../api/cloudConnections.service';

const { Title, Text } = Typography;

export default function CloudConnectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [conn, setConn]       = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState<{ type:'success'|'error'; text:string } | null>(null);

  useEffect(() => {
    if (id) cloudConnectionsService.get(id).then(r => setConn(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const handleTest = async () => {
    if (!id) return;
    setTesting(true); setTestMsg(null);
    try {
      const r = await cloudConnectionsService.test(id);
      setTestMsg({ type: r.data.success ? 'success' : 'error', text: r.data.message });
      setConn((c: any) => ({ ...c, status: r.data.success ? 'connected' : 'error' }));
    } catch (e: any) {
      setTestMsg({ type: 'error', text: e.response?.data?.detail || 'Test failed' });
    } finally { setTesting(false); }
  };

  const handleDelete = async () => {
    if (!id) return;
    try { await cloudConnectionsService.remove(id); message.success('Connection removed'); navigate('/settings/cloud-connections'); }
    catch { message.error('Delete failed'); }
  };

  if (loading) return <Spin size="large" style={{ display:'block', marginTop:80, textAlign:'center' }} />;
  if (!conn)   return <Alert type="error" message="Connection not found" />;

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/settings/cloud-connections')} style={{ marginBottom: 16 }}>Back</Button>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>{conn.name}</Title>
        <Space>
          <Button icon={<PlayCircleOutlined />} onClick={handleTest} loading={testing}>Test Connection</Button>
          <Popconfirm title="Remove this connection permanently?" onConfirm={handleDelete}>
            <Button danger icon={<DeleteOutlined />}>Remove</Button>
          </Popconfirm>
        </Space>
      </div>

      {testMsg && <Alert type={testMsg.type} message={testMsg.text} showIcon style={{ marginBottom: 16 }} closable />}

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Descriptions column={2} labelStyle={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11, textTransform:'uppercase' }} contentStyle={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>
          <Descriptions.Item label="Provider"><Tag color={conn.provider==='aws'?'orange':conn.provider==='azure'?'blue':'green'}>{conn.provider?.toUpperCase()}</Tag></Descriptions.Item>
          <Descriptions.Item label="Status">
            <Badge status={conn.status==='connected'?'success':conn.status==='error'?'error':'processing'}
                   text={<Text style={{ fontFamily:'monospace', fontSize:12, color:conn.status==='connected'?'#10B981':conn.status==='error'?'#EF4444':'#F59E0B' }}>{conn.status?.toUpperCase()}</Text>} />
          </Descriptions.Item>
          {conn.role_arn        && <Descriptions.Item label="IAM Role ARN"     span={2}>{conn.role_arn}</Descriptions.Item>}
          {conn.tenant_id       && <Descriptions.Item label="Tenant ID"               >{conn.tenant_id}</Descriptions.Item>}
          {conn.client_id       && <Descriptions.Item label="Client ID"               >{conn.client_id}</Descriptions.Item>}
          {conn.subscription_id && <Descriptions.Item label="Subscription ID"         >{conn.subscription_id}</Descriptions.Item>}
          {conn.project_id      && <Descriptions.Item label="Project ID"              >{conn.project_id}</Descriptions.Item>}
          {conn.account_id      && <Descriptions.Item label="Account ID"              >{conn.account_id}</Descriptions.Item>}
          {conn.region          && <Descriptions.Item label="Region"                  >{conn.region}</Descriptions.Item>}
          <Descriptions.Item label="Last Tested">{conn.last_tested_at ? new Date(conn.last_tested_at).toLocaleString() : 'Never'}</Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}
