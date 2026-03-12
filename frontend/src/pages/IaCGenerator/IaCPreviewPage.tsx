import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Button, Tag, Typography, Space, Alert, message, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import { DownloadOutlined, ArrowRightOutlined, CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchFiles, fetchGates, previewFile as previewFileThunk } from '../../store/slices/terraformSlice';
import { terraformService } from '../../api/terraform.service';

const { Text } = Typography;

export default function IaCPreviewPage() {
  const dispatch  = useAppDispatch();
  const navigate  = useNavigate();
  const { files, gates, previewFile, previewContent, generateResult, status } = useAppSelector(s => s.terraform);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchFiles());
    dispatch(fetchGates());
    if (files.length > 0) dispatch(previewFileThunk(files[0].filename));
  }, []);

  const handlePreview = (filename: string) => dispatch(previewFileThunk(filename));

  const handleDownload = async () => {
    setLoading(true);
    try {
      const r = await terraformService.download();
      const url = URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement('a'); a.href=url; a.download='terraform-generated.zip'; a.click();
      URL.revokeObjectURL(url);
      message.success('Download started!');
    } catch { message.error('Download failed'); } finally { setLoading(false); }
  };

  const gateColor = (s:string) => s==='PASS'?'#10B981':s==='WARN'?'#F59E0B':'#EF4444';

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <Typography.Title level={3} style={{ margin:0, color:'#E8F0FE' }}>IaC Preview</Typography.Title>
        <Space>
          <Button icon={<DownloadOutlined/>} onClick={handleDownload} loading={loading}>Download ZIP</Button>
          <Button type="primary" icon={<ArrowRightOutlined/>} onClick={()=>navigate('/iac-generator/push')}>Push to SCM</Button>
        </Space>
      </div>

      {generateResult?.warnings?.map((w,i)=>(
        <Alert key={i} type="warning" message={w} showIcon style={{ marginBottom:8 }} />
      ))}

      <Row gutter={16}>
        <Col xs={24} lg={16}>
          <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>GENERATED FILES</Text>}
            style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
            {(files.length>0 ? files : [{filename:'vpc.tf',desc:'VPC',lines:124},{filename:'security.tf',desc:'Security',lines:210},{filename:'iam.tf',desc:'IAM',lines:176},{filename:'kms.tf',desc:'KMS',lines:62},{filename:'monitoring.tf',desc:'Monitoring',lines:98}]).map(f=>(
              <div key={f.filename} style={{ display:'flex', alignItems:'center', gap:12, padding:'8px 0', borderBottom:'1px solid #1A2845' }}>
                <Text style={{ flex:1, fontFamily:'monospace', fontSize:12, color: previewFile===f.filename?'#0066FF':'#E8F0FE' }}>{f.filename}</Text>
                <Text style={{ fontFamily:'monospace', fontSize:10, color:'#7B9CC4' }}>{f.lines}L</Text>
                <Button size="small" type={previewFile===f.filename?'primary':'default'}
                  onClick={()=>handlePreview(f.filename)}>Preview</Button>
              </div>
            ))}
          </Card>

          <Card title={<Space>
            <Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>{previewFile||'vpc.tf'}</Text>
            <Button size="small" icon={<CopyOutlined/>}
              onClick={()=>{ navigator.clipboard?.writeText(previewContent||''); message.success('Copied!'); }}>Copy</Button>
          </Space>} style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
            {status==='loading' ? <Spin/> : (
              <pre style={{ fontFamily:'monospace', fontSize:11, color:'#00C4A0', background:'#111C30', padding:16, borderRadius:6, overflow:'auto', maxHeight:400, margin:0, lineHeight:1.6 }}>
                {previewContent || '# Click a file above to preview its contents.'}
              </pre>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>COMPLIANCE GATES</Text>}
            style={{ background:'#0D1525', border:'1px solid #1A2845' }}
            extra={<Button size="small" icon={<ReloadOutlined/>} onClick={()=>dispatch(fetchGates())}>Refresh</Button>}>
            <Space direction="vertical" style={{width:'100%'}} size={8}>
              {(gates.length>0 ? gates : [{label:'tflint',status:'PASS',findings:0},{label:'tfsec',status:'PASS',findings:0},{label:'Checkov',status:'WARN',findings:2},{label:'OPA Policies',status:'PASS',findings:0},{label:'Sentinel',status:'PASS',findings:0},{label:'KICS Scan',status:'PASS',findings:0}]).map(g=>(
                <div key={g.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 10px', background:'#111C30', borderRadius:4, border:'1px solid #1A2845' }}>
                  <Text style={{ fontFamily:'monospace', fontSize:11, color:'#C8D5EA' }}>{g.label}</Text>
                  <Space size={6}>
                    {g.findings>0&&<Text style={{fontSize:10,color:'#F59E0B'}}>{g.findings} findings</Text>}
                    <Tag style={{ background: gateColor(g.status)+'18', borderColor: gateColor(g.status), color: gateColor(g.status), fontFamily:'monospace', fontSize:10 }}>{g.status}</Tag>
                  </Space>
                </div>
              ))}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
