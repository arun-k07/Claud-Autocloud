import React, { useState } from 'react';
import { Steps, Card, Form, Input, Select, Button, Alert, Typography, Space, Row, Col, Divider, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined, CheckCircleOutlined, LoadingOutlined } from '@ant-design/icons';
import { useAppDispatch } from '../../hooks';
import { createConnection, testConnection } from '../../store/slices/cloudConnectionsSlice';

const { Title, Text, Paragraph } = Typography;

const STEPS = ['Select Provider', 'Configure OIDC', 'Test Connection', 'Confirm'];

const OIDC_HELP: Record<string, { title: string; steps: string[]; fields: any[] }> = {
  aws: {
    title: 'AWS — OIDC + IAM Role Assumption',
    steps: [
      '1. In AWS IAM, create a new Identity Provider (type: OpenID Connect)',
      '2. Provider URL: your CloudPlatform OIDC issuer URL',
      '3. Create an IAM Role and add the OIDC provider as a trusted entity',
      '4. Attach your required IAM policies to the role',
      '5. Paste the Role ARN below',
    ],
    fields: [
      { name: 'name',       label: 'Connection Name',    placeholder: 'prod-aws-us-east-1',      required: true },
      { name: 'role_arn',   label: 'IAM Role ARN',       placeholder: 'arn:aws:iam::123456789:role/CloudPlatformRole', required: true },
      { name: 'account_id', label: 'AWS Account ID',     placeholder: '123456789012' },
      { name: 'region',     label: 'Default Region',     placeholder: 'us-east-1' },
    ],
  },
  azure: {
    title: 'Azure — Workload Identity Federation',
    steps: [
      '1. In Azure AD, create an App Registration',
      '2. Under Certificates & Secrets → Federated Credentials, add a credential',
      '3. Set Issuer to your CloudPlatform OIDC URL',
      '4. Set Subject to the audience CloudPlatform will use',
      '5. Paste the Client ID and Tenant ID below',
    ],
    fields: [
      { name: 'name',            label: 'Connection Name',  placeholder: 'prod-azure-eastus',      required: true },
      { name: 'tenant_id',       label: 'Tenant ID (Directory ID)', placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', required: true },
      { name: 'client_id',       label: 'Client ID (App ID)',       placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', required: true },
      { name: 'subscription_id', label: 'Subscription ID',          placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx' },
    ],
  },
  gcp: {
    title: 'GCP — Workload Identity Federation',
    steps: [
      '1. In GCP IAM, create a Workload Identity Pool',
      '2. Add an OIDC provider pointing to your CloudPlatform issuer URL',
      '3. Grant the Workload Identity User role to your service account',
      '4. Note the Workload Identity Pool Provider resource name',
      '5. Fill in the fields below',
    ],
    fields: [
      { name: 'name',         label: 'Connection Name',           placeholder: 'prod-gcp-us-central1', required: true },
      { name: 'project_id',   label: 'GCP Project ID',            placeholder: 'my-project-123456',    required: true },
      { name: 'workload_pool',label: 'Workload Identity Pool ID',  placeholder: 'cloudplatform-pool',   required: true },
      { name: 'region',       label: 'Default Region',            placeholder: 'us-central1' },
    ],
  },
};

export default function CloudConnectionCreatePage() {
  const dispatch   = useAppDispatch();
  const navigate   = useNavigate();
  const [step, setStep]         = useState(0);
  const [provider, setProvider] = useState('');
  const [form]                  = Form.useForm();
  const [loading, setLoading]   = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<any>(null);
  const [error, setError]       = useState<string | null>(null);

  const goNext = async () => {
    if (step === 0) {
      if (!provider) { message.warning('Select a cloud provider'); return; }
      setStep(1); return;
    }
    if (step === 1) {
      try {
        const vals = await form.validateFields();
        setLoading(true); setError(null);
        const r = await dispatch(createConnection({ ...vals, provider }));
        if (createConnection.fulfilled.match(r)) {
          setCreatedId(r.payload.id);
          setStep(2);
        } else {
          setError(r.payload as string || 'Creation failed');
        }
      } catch {} finally { setLoading(false); }
      return;
    }
    if (step === 2) {
      if (!createdId) return;
      setLoading(true);
      const r = await dispatch(testConnection(createdId));
      if (testConnection.fulfilled.match(r)) {
        setTestResult(r.payload);
        setStep(3);
      } else {
        setError('Connection test failed — check your OIDC configuration');
      }
      setLoading(false); return;
    }
    navigate('/settings/cloud-connections');
  };

  const help = OIDC_HELP[provider];

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/settings/cloud-connections')} style={{ marginBottom: 16 }}>Back</Button>
      <Title level={3} style={{ color: '#E8F0FE', marginBottom: 24 }}>Add Cloud Connection</Title>
      <Steps current={step} items={STEPS.map(t => ({ title: t }))} style={{ marginBottom: 32 }} />

      {error && <Alert type="error" message={error} closable onClose={() => setError(null)} style={{ marginBottom: 16 }} />}

      <Card style={{ background: '#0D1525', border: '1px solid #1A2845' }}>
        {/* Step 0 — provider selection */}
        {step === 0 && (
          <Row gutter={16}>
            {['aws', 'azure', 'gcp'].map(c => (
              <Col span={8} key={c}>
                <Card hoverable onClick={() => setProvider(c)}
                  style={{ background: provider===c?'#0D2A5E':'#111C30', border:`2px solid ${provider===c?'#0066FF':'#1A2845'}`, textAlign:'center', cursor:'pointer' }}>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>{c==='aws'?'🟠':c==='azure'?'🔵':'🟢'}</div>
                  <Text style={{ color: '#E8F0FE', fontWeight: 600, display: 'block' }}>{c.toUpperCase()}</Text>
                  <Text style={{ color: '#7B9CC4', fontSize: 11 }}>
                    {c==='aws' ? 'Amazon Web Services' : c==='azure' ? 'Microsoft Azure' : 'Google Cloud Platform'}
                  </Text>
                </Card>
              </Col>
            ))}
          </Row>
        )}

        {/* Step 1 — OIDC config */}
        {step === 1 && help && (
          <>
            <Alert type="info" message={help.title} description={
              <ul style={{ margin:'8px 0 0', paddingLeft: 20 }}>
                {help.steps.map((s, i) => <li key={i} style={{ color:'#7B9CC4', fontSize:12, marginBottom:4 }}>{s}</li>)}
              </ul>
            } style={{ marginBottom: 20 }} />
            <Form form={form} layout="vertical">
              {help.fields.map(f => (
                <Form.Item key={f.name} name={f.name} label={f.label} rules={f.required?[{required:true}]:[]}>
                  <Input placeholder={f.placeholder} style={{ fontFamily:'monospace' }} />
                </Form.Item>
              ))}
            </Form>
          </>
        )}

        {/* Step 2 — Test */}
        {step === 2 && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            {loading
              ? <Space direction="vertical"><LoadingOutlined style={{ fontSize:48, color:'#0066FF' }} /><Text style={{ color:'#7B9CC4' }}>Testing OIDC connection…</Text></Space>
              : <Space direction="vertical"><Text style={{ color:'#E8F0FE', fontSize:16 }}>Click "Test Connection" to verify your OIDC configuration</Text><Text style={{ color:'#7B9CC4', fontSize:12 }}>This will call sts:GetCallerIdentity (AWS) or equivalent</Text></Space>
            }
          </div>
        )}

        {/* Step 3 — Success */}
        {step === 3 && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <CheckCircleOutlined style={{ fontSize: 64, color: '#10B981', marginBottom: 16 }} />
            <Title level={4} style={{ color: '#E8F0FE' }}>Connection Verified!</Title>
            {testResult && <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:12 }}>{testResult.message}</Text>}
          </div>
        )}

        <Divider style={{ borderColor: '#1A2845', margin: '24px 0' }} />
        <div style={{ display:'flex', justifyContent:'space-between' }}>
          <Button onClick={() => setStep(s => Math.max(0, s-1))} disabled={step===0 || step===3}>← Back</Button>
          <Button type="primary" onClick={goNext} loading={loading}>
            {step===0?'Next: Configure OIDC →': step===1?'Save & Continue →': step===2?'Test Connection': 'Finish →'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
