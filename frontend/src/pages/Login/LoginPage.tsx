import React, { useState } from 'react';
import { Form, Input, Button, Alert, Typography, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { loginThunk, clearError } from '../../store/slices/authSlice';

const { Title, Text } = Typography;

export default function LoginPage() {
  const dispatch  = useAppDispatch();
  const navigate  = useNavigate();
  const { status, error } = useAppSelector(s => s.auth);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [form] = Form.useForm();

  const onSubmit = async (values: any) => {
    const result = await dispatch(loginThunk(values));
    if (loginThunk.fulfilled.match(result)) {
      navigate('/');
    } else if ((result.payload as string)?.includes('mfa')) {
      setMfaRequired(true);
    }
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#080C14', backgroundImage:'linear-gradient(rgba(0,102,255,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(0,102,255,0.04) 1px,transparent 1px)', backgroundSize:'40px 40px' }}>
      <div style={{ width:420, background:'#0D1525', border:'1px solid #1A2845', borderRadius:12, padding:'40px 48px', boxShadow:'0 0 80px rgba(0,102,255,0.08)' }}>
        <Space direction="vertical" size={4} style={{ marginBottom:32, width:'100%' }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:40,height:40,background:'linear-gradient(135deg,#0066FF,#00C4A0)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'monospace',fontWeight:700,fontSize:16,color:'#fff' }}>CP</div>
            <div>
              <Title level={4} style={{ margin:0, color:'#E8F0FE', fontFamily:'monospace' }}>CloudPlatform</Title>
              <Text style={{ color:'#3D5A80', fontSize:10, fontFamily:'monospace', letterSpacing:'0.1em' }}>ENTERPRISE EDITION · SOC 2 CERTIFIED</Text>
            </div>
          </div>
        </Space>

        {error && <Alert message={error} type="error" style={{ marginBottom:20 }} onClose={() => dispatch(clearError())} closable />}

        <Form form={form} layout="vertical" onFinish={onSubmit} initialValues={{ email:'admin@autocloud.dev', password:'AutoCloud@2024!' }}>
          <Form.Item name="email" label={<Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:10, letterSpacing:'0.1em' }}>EMAIL ADDRESS</Text>} rules={[{required:true,type:'email'}]}>
            <Input size="large" placeholder="you@company.com" style={{ fontFamily:'monospace', background:'#111C30', borderColor:'#1A2845', color:'#E8F0FE' }} />
          </Form.Item>
          <Form.Item name="password" label={<Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:10, letterSpacing:'0.1em' }}>PASSWORD</Text>} rules={[{required:true}]}>
            <Input.Password size="large" placeholder="••••••••••••" style={{ fontFamily:'monospace', background:'#111C30', borderColor:'#1A2845', color:'#E8F0FE' }} />
          </Form.Item>
          {mfaRequired && (
            <Form.Item name="mfa_code" label={<Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:10, letterSpacing:'0.1em' }}>MFA CODE</Text>} rules={[{required:true}]}>
              <Input size="large" maxLength={8} placeholder="6-digit TOTP code" style={{ fontFamily:'monospace', background:'#111C30', borderColor:'#1A2845', color:'#E8F0FE' }} autoFocus />
            </Form.Item>
          )}
          <Button htmlType="submit" type="primary" size="large" block loading={status==='loading'} style={{ marginTop:8, fontFamily:'monospace', fontWeight:600, letterSpacing:'0.05em' }}>
            {status==='loading' ? 'Authenticating…' : mfaRequired ? 'Verify MFA →' : 'Sign In →'}
          </Button>
        </Form>
        <div style={{ marginTop:24, textAlign:'center' }}>
          <Space>
            <div style={{ width:5,height:5,borderRadius:'50%',background:'#10B981' }} />
            <Text style={{ color:'#3D5A80', fontSize:9, fontFamily:'monospace', letterSpacing:'0.1em' }}>MFA · SAML · Zero Trust · CIS L2</Text>
          </Space>
        </div>
      </div>
    </div>
  );
}
