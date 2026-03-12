import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Tag, Button, Space, Typography, Alert, Spin, message } from 'antd';
import { ArrowLeftOutlined, SyncOutlined, SafetyOutlined } from '@ant-design/icons';
import { landingZonesService } from '../../api/landingZones.service';

const { Title, Text } = Typography;

export default function LandingZoneDetailPage() {
  const { id } = useParams<{id:string}>();
  const navigate = useNavigate();
  const [lz, setLz]           = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) landingZonesService.get(id).then(r=>setLz(r.data)).catch(()=>{}).finally(()=>setLoading(false));
  }, [id]);

  if (loading) return <Spin size="large" style={{ display:'block', marginTop:80, textAlign:'center' }} />;
  if (!lz) return <Alert type="error" message="Landing zone not found" />;

  const handleDrift = async () => {
    try { await landingZonesService.driftCheck(id!); message.success('Drift check triggered'); }
    catch { message.error('Failed'); }
  };

  const handleAssess = async () => {
    try { await landingZonesService.complianceAssess(id!); message.success('Compliance assessment started'); }
    catch { message.error('Failed'); }
  };

  return (
    <div>
      <Button icon={<ArrowLeftOutlined/>} onClick={()=>navigate('/landing-zones')} style={{ marginBottom:16 }}>Back</Button>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>{lz.name}</Title>
        <Space>
          <Button icon={<SyncOutlined/>} onClick={handleDrift}>Drift Check</Button>
          <Button icon={<SafetyOutlined/>} onClick={handleAssess}>Compliance Assessment</Button>
          <Button type="primary" onClick={()=>navigate('/iac-generator')}>Generate IaC</Button>
        </Space>
      </div>
      {lz.drift_detected && <Alert type="error" message="Infrastructure drift detected — reconcile to resolve" style={{ marginBottom:16 }} />}
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Descriptions column={2} labelStyle={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }} contentStyle={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>
          <Descriptions.Item label="Provider"><Tag color={lz.provider==='aws'?'orange':lz.provider==='azure'?'blue':'green'}>{lz.provider?.toUpperCase()}</Tag></Descriptions.Item>
          <Descriptions.Item label="Status"><Tag color={lz.status==='active'?'success':'processing'}>{lz.status?.toUpperCase()}</Tag></Descriptions.Item>
          <Descriptions.Item label="Region">{lz.region||'—'}</Descriptions.Item>
          <Descriptions.Item label="Environment"><Tag>{(lz.environment||'PROD').toUpperCase()}</Tag></Descriptions.Item>
          <Descriptions.Item label="CIDR Block">{lz.cidr_block||'—'}</Descriptions.Item>
          <Descriptions.Item label="Blueprint">{lz.blueprint||'hub-spoke'}</Descriptions.Item>
          <Descriptions.Item label="Created">{lz.created_at ? new Date(lz.created_at).toLocaleString() : '—'}</Descriptions.Item>
          <Descriptions.Item label="Drift"><Tag color={lz.drift_detected?'error':'success'}>{lz.drift_detected?'DETECTED':'CLEAN'}</Tag></Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}
