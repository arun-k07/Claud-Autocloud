import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Select, Button, Alert, Typography, Space, Divider, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined, CloudUploadOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { pushToScm, clearPushResult } from '../../store/slices/terraformSlice';
import { fetchScmConnections } from '../../store/slices/integrationsSlice';

const { Title, Text, Link } = Typography;

export default function IaCPushPage() {
  const dispatch  = useAppDispatch();
  const navigate  = useNavigate();
  const { pushResult, status } = useAppSelector(s => s.terraform);
  const { scmConnections }     = useAppSelector(s => s.integrations);
  const [form]                 = Form.useForm();

  useEffect(() => { dispatch(fetchScmConnections()); return ()=>{ dispatch(clearPushResult()); }; }, []);

  const handlePush = async (vals: any) => {
    const result = await dispatch(pushToScm({
      scm_connection_id: vals.scm_connection_id,
      repo_name:  vals.repo_name,
      branch:     vals.branch || 'main',
      namespace:  vals.namespace,
      provider:   'aws', environment: 'production',
    }));
    if (pushToScm.fulfilled.match(result)) {
      message.success('Push complete!');
    } else {
      message.error('Push failed');
    }
  };

  return (
    <div style={{ maxWidth:640, margin:'0 auto' }}>
      <Button icon={<ArrowLeftOutlined/>} onClick={()=>navigate('/iac-generator/preview')} style={{ marginBottom:16 }}>Back to Preview</Button>
      <Title level={3} style={{ color:'#E8F0FE', marginBottom:24 }}>Push to SCM</Title>

      {pushResult && (
        <Alert
          type={pushResult.status==='pushed'?'success':pushResult.status==='not_configured'?'warning':'error'}
          message={pushResult.message}
          description={
            pushResult.status==='pushed' ? (
              <Space direction="vertical">
                <Text style={{color:'#7B9CC4',fontSize:12}}>Repository: <Link href={pushResult.repository_url} target="_blank">{pushResult.repository_url}</Link></Text>
                <Text style={{color:'#7B9CC4',fontSize:12}}>Commit: <code>{pushResult.commit_id?.slice(0,8)}</code></Text>
              </Space>
            ) : pushResult.instructions ? (
              <ol style={{paddingLeft:16,marginTop:8}}>{pushResult.instructions.map((s:string,i:number)=><li key={i} style={{color:'#7B9CC4',fontSize:12,marginBottom:4}}>{s}</li>)}</ol>
            ) : null
          }
          showIcon style={{ marginBottom:24 }}
        />
      )}

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Form form={form} layout="vertical" onFinish={handlePush}>
          <Form.Item name="scm_connection_id" label="SCM Connection">
            <Select placeholder={scmConnections.length>0 ? 'Select connection' : 'No connections — add one in Settings > SCM'}
              options={scmConnections.map(c=>({ value:c.id, label:`${c.name} (${c.provider})` }))}
              notFoundContent={
                <Text style={{color:'#7B9CC4',fontSize:12}}>
                  No SCM connections configured. <Link onClick={()=>navigate('/settings/integrations/scm')}>Add one →</Link>
                </Text>
              }
            />
          </Form.Item>
          <Form.Item name="repo_name" label="Repository Name" rules={[{required:true}]} initialValue="iac-terraform-generated">
            <Input placeholder="iac-terraform-generated" style={{ fontFamily:'monospace' }} />
          </Form.Item>
          <Form.Item name="namespace" label="Namespace / Group">
            <Input placeholder="cloudplatform-iac" style={{ fontFamily:'monospace' }} />
          </Form.Item>
          <Form.Item name="branch" label="Branch" initialValue="main">
            <Input placeholder="main" style={{ fontFamily:'monospace' }} />
          </Form.Item>

          <Divider style={{ borderColor:'#1A2845' }} />
          <Button type="primary" htmlType="submit" icon={<CloudUploadOutlined/>} loading={status==='pushing'} block size="large">
            Push to SCM
          </Button>
        </Form>

        <div style={{ marginTop:16, padding:'10px 12px', background:'#111C30', borderRadius:4, border:'1px solid #1A2845' }}>
          <Text style={{ fontFamily:'monospace', fontSize:10, color:'#7B9CC4' }}>
            ℹ No SCM connection? <Link onClick={()=>navigate('/settings/integrations/scm')}>Configure SCM integration →</Link>
          </Text>
        </div>
      </Card>
    </div>
  );
}
