import React, { useState } from 'react';
import { Steps, Card, Button, Typography, Row, Col, Checkbox, Select, Form, Input, InputNumber, Space, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ThunderboltOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { setSelectedCloud, setSelectedResources, setParameters, generateTf } from '../../store/slices/terraformSlice';

const { Title, Text } = Typography;

const RESOURCES: Record<string,Record<string,string[]>> = {
  aws: {
    Networking: ['VPC','Public Subnets','Private Subnets','Security Groups','NACLs','ALB / NLB','Transit Gateway','VPN Gateway'],
    Compute:    ['EC2 + Auto Scaling','EKS Cluster','ECS Cluster + Service'],
    Storage:    ['S3 Bucket (encrypted)','EFS'],
    Database:   ['RDS (Postgres/MySQL)','DynamoDB','ElastiCache Redis'],
    Security:   ['KMS CMK','IAM Role + Policy','WAF','Shield Advanced','Secrets Manager'],
    Monitoring: ['CloudTrail','CloudWatch Logs + Alarms','GuardDuty','SecurityHub','Config'],
  },
  azure: {
    Networking: ['Virtual Network','Subnets','NSG','Application Gateway','VPN Gateway'],
    Compute:    ['VM Scale Set','AKS Cluster'],
    Storage:    ['Storage Account','Azure Files'],
    Database:   ['Azure SQL','Cosmos DB','Azure Cache for Redis'],
    Security:   ['Key Vault','Managed Identity','Azure Policy','Defender for Cloud'],
    Monitoring: ['Log Analytics','Azure Monitor','Activity Log','Sentinel'],
  },
  gcp: {
    Networking: ['VPC Network','Subnets','Firewall Rules','Cloud Load Balancing','Cloud VPN'],
    Compute:    ['GKE Cluster','Compute Engine + MIG'],
    Storage:    ['Cloud Storage (GCS)','Filestore'],
    Database:   ['Cloud SQL','Spanner','Firestore','Memorystore Redis'],
    Security:   ['KMS KeyRing','IAM Binding','VPC Service Controls','Security Command Center'],
    Monitoring: ['Cloud Logging','Cloud Monitoring','Cloud Audit Logs'],
  },
};

const WIZARD_STEPS = ['Select Cloud','Select Resources','Configure Parameters','Generate'];

export default function IaCGeneratorPage() {
  const dispatch   = useAppDispatch();
  const navigate   = useNavigate();
  const { selectedCloud, selectedResources, status } = useAppSelector(s => s.terraform);
  const [localStep, setLocalStep]      = useState(0);
  const [localCloud, setLocalCloud]    = useState(selectedCloud || '');
  const [checked, setChecked]          = useState<string[]>(selectedResources);
  const [params, setParams]            = useState<Record<string,any>>({ environment:'production', cidr:'10.4.0.0/16', region:'us-east-1', compliance_frameworks:['CIS','NIST','SOC2'] });

  const handleNext = () => {
    if (localStep === 0 && !localCloud) { message.warning('Select a cloud provider'); return; }
    if (localStep === 1 && checked.length === 0) { message.warning('Select at least one resource'); return; }
    setLocalStep(s => s+1);
  };

  const handleGenerate = async () => {
    dispatch(setSelectedCloud(localCloud));
    dispatch(setSelectedResources(checked));
    dispatch(setParameters(params));
    const result = await dispatch(generateTf({
      provider:     localCloud,
      environment:  params.environment,
      cidr:         params.cidr,
      resources:    checked,
      parameters:   params,
      compliance_frameworks: params.compliance_frameworks,
    }));
    if (generateTf.fulfilled.match(result)) {
      message.success('Terraform generated successfully!');
      navigate('/iac-generator/testing-results');
    } else {
      message.error('Generation failed');
    }
  };

  const stepContent = [
    // Step 0 — Cloud
    <Row gutter={16} key="cloud">
      {['aws','azure','gcp'].map(c=>(
        <Col span={8} key={c}>
          <Card hoverable onClick={()=>setLocalCloud(c)}
            style={{ background:localCloud===c?'#0D2A5E':'#111C30', border:`2px solid ${localCloud===c?'#0066FF':'#1A2845'}`, textAlign:'center', cursor:'pointer' }}>
            <div style={{ fontSize:48, marginBottom:8 }}>{c==='aws'?'🟠':c==='azure'?'🔵':'🟢'}</div>
            <Text style={{ color:'#E8F0FE', fontWeight:600, fontSize:16 }}>{c.toUpperCase()}</Text>
            <Text style={{ display:'block', color:'#7B9CC4', fontSize:12, marginTop:4 }}>
              {c==='aws'?'Amazon Web Services':c==='azure'?'Microsoft Azure':'Google Cloud Platform'}
            </Text>
          </Card>
        </Col>
      ))}
    </Row>,

    // Step 1 — Resources
    <div key="resources">
      <Text style={{ color:'#7B9CC4', marginBottom:16, display:'block' }}>Select the infrastructure resources to generate. Selected: <strong style={{color:'#0066FF'}}>{checked.length}</strong></Text>
      {localCloud && Object.entries(RESOURCES[localCloud]||{}).map(([cat, items])=>(
        <Card key={cat} size="small" title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>{cat.toUpperCase()}</Text>}
          style={{ background:'#111C30', border:'1px solid #1A2845', marginBottom:8 }}>
          <Checkbox.Group value={checked} onChange={v=>setChecked(v as string[])}
            options={items.map(i=>({ label:<Text style={{color:'#C8D5EA'}}>{i}</Text>, value:i }))} />
        </Card>
      ))}
    </div>,

    // Step 2 — Parameters
    <Form key="params" layout="vertical" initialValues={params} onValuesChange={(_,all)=>setParams({...params,...all})}>
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="environment" label="Environment">
            <Select options={['production','staging','development'].map(v=>({value:v,label:v}))} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="region" label="Primary Region">
            <Input placeholder="us-east-1" style={{fontFamily:'monospace'}} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="cidr" label="VPC CIDR Block">
            <Input placeholder="10.4.0.0/16" style={{fontFamily:'monospace'}} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="compliance_frameworks" label="Compliance Frameworks">
            <Checkbox.Group options={['CIS','NIST','SOC2','PCI-DSS'].map(v=>({label:v,value:v}))} />
          </Form.Item>
        </Col>
      </Row>
    </Form>,

    // Step 3 — Generate
    <Space key="gen" direction="vertical" style={{width:'100%',textAlign:'center'}} size={16}>
      <Text style={{ color:'#7B9CC4' }}>Ready to generate Terraform for:</Text>
      <Text style={{ color:'#E8F0FE', fontFamily:'monospace', fontSize:16 }}>
        {localCloud.toUpperCase()} • {checked.length} resources • {params.environment}
      </Text>
      <Text style={{ color:'#7B9CC4', fontSize:12 }}>Resources: {checked.join(', ')}</Text>
    </Space>,
  ];

  return (
    <div style={{ maxWidth:860, margin:'0 auto' }}>
      <Title level={3} style={{ color:'#E8F0FE', marginBottom:24 }}>IaC Generator</Title>
      <Steps current={localStep} items={WIZARD_STEPS.map(t=>({title:t}))} style={{ marginBottom:32 }} />

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845', minHeight:360 }}>
        {stepContent[localStep]}
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:32 }}>
          <Button onClick={()=>setLocalStep(s=>Math.max(0,s-1))} disabled={localStep===0}>← Back</Button>
          {localStep < WIZARD_STEPS.length-1
            ? <Button type="primary" onClick={handleNext}>Next →</Button>
            : <Button type="primary" icon={<ThunderboltOutlined/>} onClick={handleGenerate} loading={status==='generating'}>
                Generate Terraform
              </Button>
          }
        </div>
      </Card>
    </div>
  );
}
