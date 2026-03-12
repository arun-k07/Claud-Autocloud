import React, { useState } from 'react';
import { Steps, Card, Button, Form, Input, Select, Checkbox, Row, Col, Typography, Alert, Space, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { landingZonesService } from '../../api/landingZones.service';

const { Title, Text } = Typography;
const STEPS = ['Cloud Provider','Blueprint','Identity','Network','Security Policies','Review & Generate'];

const BLUEPRINTS = [
  { value:'hub-spoke',  label:'Hub-Spoke (Recommended)',  desc:'Central hub VPC with spoke peering — enterprise standard' },
  { value:'flat',       label:'Flat Network',              desc:'Single VPC, fewer hops — suitable for dev/test' },
  { value:'zero-trust', label:'Zero-Trust',                desc:'Identity-only communication, no implicit network trust' },
];
const CLOUDS    = ['aws','azure','gcp'];
const REGIONS: Record<string,string[]> = {
  aws:   ['us-east-1','us-west-2','eu-west-1','ap-southeast-1'],
  azure: ['eastus','westeurope','southeastasia','uksouth'],
  gcp:   ['us-central1','us-east1','europe-west1','asia-southeast1'],
};
const FRAMEWORKS = ['CIS Level 2','NIST 800-53','SOC 2','PCI-DSS','ISO 27001'];

export default function LandingZoneCreatePage() {
  const navigate  = useNavigate();
  const [step, setStep]       = useState(0);
  const [form]                = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string|null>(null);

  const provider  = Form.useWatch('provider', form);

  const nextStep = async () => {
    try { await form.validateFields(); setStep(s=>Math.min(s+1, STEPS.length-1)); }
    catch {}
  };

  const handleCreate = async () => {
    setLoading(true); setError(null);
    try {
      const vals = form.getFieldsValue(true);
      await landingZonesService.create({
        name:                vals.name || `lz-${vals.provider}-${Date.now()}`,
        provider:            vals.provider,
        blueprint:           vals.blueprint,
        environment:         'production',
        region:              vals.region,
        cidr_block:          vals.cidr_block,
        identity_provider:   vals.identity_provider,
        compliance_frameworks: vals.frameworks || ['CIS Level 2'],
      });
      message.success('Landing zone creation started! Terraform generation queued.');
      navigate('/landing-zones');
    } catch(e:any) {
      setError(e.response?.data?.detail || 'Creation failed');
    } finally { setLoading(false); }
  };

  const stepContent = [
    // Step 0: Provider
    <div key="0">
      <Text style={{ color:'#7B9CC4', display:'block', marginBottom:16 }}>Select your target cloud provider.</Text>
      <Form.Item name="provider" rules={[{required:true,message:'Select a provider'}]}>
        <Row gutter={16}>
          {CLOUDS.map(c=>(
            <Col span={8} key={c}>
              <Card hoverable onClick={()=>form.setFieldValue('provider',c)}
                style={{ background: provider===c?'#0D2A5E':'#111C30', border:`2px solid ${provider===c?'#0066FF':'#1A2845'}`, textAlign:'center', cursor:'pointer' }}>
                <div style={{ fontSize:32 }}>{c==='aws'?'🟠':c==='azure'?'🔵':'🟢'}</div>
                <Text style={{ color:'#E8F0FE', fontWeight:600 }}>{c.toUpperCase()}</Text>
                <Text style={{ display:'block', color:'#7B9CC4', fontSize:11 }}>{c==='aws'?'Amazon Web Services':c==='azure'?'Microsoft Azure':'Google Cloud Platform'}</Text>
              </Card>
            </Col>
          ))}
        </Row>
      </Form.Item>
    </div>,

    // Step 1: Blueprint
    <div key="1">
      <Text style={{ color:'#7B9CC4', display:'block', marginBottom:16 }}>Choose your network architecture blueprint.</Text>
      <Form.Item name="blueprint" rules={[{required:true}]}>
        <Select size="large" placeholder="Select blueprint" style={{ width:'100%' }}
          options={BLUEPRINTS.map(b=>({ value:b.value, label: <><Text style={{color:'#E8F0FE'}}>{b.label}</Text><Text style={{color:'#7B9CC4',fontSize:11,display:'block'}}>{b.desc}</Text></> }))} />
      </Form.Item>
    </div>,

    // Step 2: Identity
    <div key="2">
      <Text style={{ color:'#7B9CC4', display:'block', marginBottom:16 }}>Configure identity provider for this landing zone.</Text>
      <Form.Item name="identity_provider" label="Identity Provider">
        <Select size="large" placeholder="Select identity provider" options={[
          { value:'aws_sso_azure_ad', label:'AWS SSO + Azure AD Federation' },
          { value:'entra_id_pim',     label:'Entra ID (Azure AD) with JIT PIM' },
          { value:'gcp_workload',     label:'GCP Workload Identity with OIDC' },
        ]} />
      </Form.Item>
    </div>,

    // Step 3: Network
    <div key="3">
      <Form.Item name="name" label="Landing Zone Name" rules={[{required:true}]}>
        <Input size="large" placeholder="e.g. prod-aws-us-east-1" style={{ fontFamily:'monospace' }} />
      </Form.Item>
      <Form.Item name="region" label="Region" rules={[{required:true}]}>
        <Select size="large" placeholder="Select region"
          options={(REGIONS[provider] || REGIONS.aws).map(r=>({value:r,label:r}))} />
      </Form.Item>
      <Form.Item name="cidr_block" label="CIDR Block" rules={[{required:true,pattern:/^\d+\.\d+\.\d+\.\d+\/\d+$/,message:'Enter a valid CIDR e.g. 10.4.0.0/16'}]} initialValue="10.4.0.0/16">
        <Input size="large" placeholder="10.4.0.0/16" style={{ fontFamily:'monospace' }} />
      </Form.Item>
    </div>,

    // Step 4: Security frameworks
    <div key="4">
      <Text style={{ color:'#7B9CC4', display:'block', marginBottom:16 }}>Select compliance frameworks to enforce. CIS Level 2 is always enabled.</Text>
      <Form.Item name="frameworks" initialValue={['CIS Level 2']}>
        <Checkbox.Group style={{ width:'100%' }}>
          <Row gutter={[0,12]}>
            {FRAMEWORKS.map(f=>(
              <Col span={24} key={f}>
                <Checkbox value={f} disabled={f==='CIS Level 2'} style={{ color:'#E8F0FE' }}>{f}</Checkbox>
              </Col>
            ))}
          </Row>
        </Checkbox.Group>
      </Form.Item>
    </div>,

    // Step 5: Review
    <div key="5">
      <Text style={{ color:'#7B9CC4', display:'block', marginBottom:16 }}>Review your configuration and generate Terraform.</Text>
      {['provider','blueprint','region','cidr_block','identity_provider','frameworks'].map(k=>(
        <Row key={k} style={{ marginBottom:8 }}>
          <Col span={8}><Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:12, textTransform:'uppercase' }}>{k.replace('_',' ')}</Text></Col>
          <Col span={16}><Text style={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:12 }}>{JSON.stringify(form.getFieldValue(k))}</Text></Col>
        </Row>
      ))}
      {error && <Alert type="error" message={error} style={{ marginTop:16 }} />}
    </div>,
  ];

  return (
    <div style={{ maxWidth:720, margin:'0 auto' }}>
      <Button icon={<ArrowLeftOutlined/>} onClick={()=>navigate('/landing-zones')} style={{ marginBottom:16 }}>Back</Button>
      <Title level={3} style={{ color:'#E8F0FE', marginBottom:24 }}>Create Landing Zone</Title>

      <Steps current={step} items={STEPS.map(t=>({title:t}))} style={{ marginBottom:32 }} />

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Form form={form} layout="vertical">
          {stepContent[step]}
        </Form>

        <div style={{ display:'flex', justifyContent:'space-between', marginTop:24 }}>
          <Button onClick={()=>setStep(s=>Math.max(0,s-1))} disabled={step===0}>← Back</Button>
          {step < STEPS.length-1
            ? <Button type="primary" onClick={nextStep}>Next →</Button>
            : <Button type="primary" icon={<ThunderboltOutlined/>} onClick={handleCreate} loading={loading}>
                Generate Terraform + Create Pipeline
              </Button>
          }
        </div>
      </Card>
    </div>
  );
}
