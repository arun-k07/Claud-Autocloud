import React, { useEffect, useRef, useState } from 'react';
import { Card, Button, Tag, Typography, Space, Progress, Collapse, Alert, Row, Col, Statistic, Divider, Timeline, message } from 'antd';
import { PlayCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, WarningOutlined, LoadingOutlined, ReloadOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { runValidation, fetchLatest, resetValidation } from '../../store/slices/validationSlice';

const { Title, Text } = Typography;

const STAGE_ICONS: Record<string, React.ReactNode> = {
  pending: <span style={{ color:'#3D5A80' }}>○</span>,
  running: <LoadingOutlined style={{ color:'#0066FF' }} />,
  success: <CheckCircleOutlined style={{ color:'#10B981' }} />,
  warning: <WarningOutlined style={{ color:'#F59E0B' }} />,
  failed:  <CloseCircleOutlined style={{ color:'#EF4444' }} />,
  skipped: <span style={{ color:'#3D5A80' }}>—</span>,
};
const STAGE_COLOR: Record<string, string> = {
  pending:'default', running:'processing', success:'success', warning:'warning', failed:'error', skipped:'default',
};

export default function ValidationResultsPage() {
  const dispatch  = useAppDispatch();
  const navigate  = useNavigate();
  const { stages, overallStatus, status, jobId, startedAt, finishedAt } = useAppSelector(s => s.validation);
  const [polling, setPolling] = useState(false);
  const pollRef = useRef<NodeJS.Timeout|null>(null);

  // Poll for live updates while running
  useEffect(() => {
    dispatch(fetchLatest());
  }, []);

  useEffect(() => {
    if (overallStatus === 'running' && jobId) {
      setPolling(true);
      pollRef.current = setInterval(() => dispatch(fetchLatest()), 2500);
    } else {
      setPolling(false);
      if (pollRef.current) clearInterval(pollRef.current);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [overallStatus, jobId]);

  const handleRun = async () => {
    dispatch(resetValidation());
    const r = await dispatch(runValidation(jobId || undefined));
    if (runValidation.fulfilled.match(r)) {
      message.success('Validation pipeline started');
    } else {
      message.error('Failed to start validation');
    }
  };

  const passedCount  = stages.filter(s => s.status === 'success').length;
  const warnCount    = stages.filter(s => s.status === 'warning').length;
  const failedCount  = stages.filter(s => s.status === 'failed').length;
  const totalDone    = stages.filter(s => s.status !== 'pending').length;
  const progress     = Math.round((totalDone / stages.length) * 100);

  const overallColor = overallStatus === 'passed' ? '#10B981' : overallStatus === 'failed' ? '#EF4444' : overallStatus === 'running' ? '#0066FF' : '#7B9CC4';

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Terraform Validation Pipeline</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>
            fmt → validate → tflint → checkov → terrascan → terratest → plan → apply
          </Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined/>} onClick={() => dispatch(fetchLatest())} loading={polling}>Refresh</Button>
          <Button type="primary" icon={<PlayCircleOutlined/>} onClick={handleRun} loading={status==='loading' || overallStatus==='running'}>
            {overallStatus==='running' ? 'Running…' : 'Run Pipeline'}
          </Button>
          {overallStatus === 'passed' && (
            <Button type="primary" icon={<ArrowRightOutlined/>} onClick={()=>navigate('/iac-generator/push')} style={{ background:'#10B981', borderColor:'#10B981' }}>
              Push to SCM →
            </Button>
          )}
        </Space>
      </div>

      {/* Overall status banner */}
      {overallStatus !== 'idle' && (
        <Alert
          type={overallStatus==='passed'?'success':overallStatus==='failed'?'error':overallStatus==='running'?'info':'warning'}
          message={
            <Space>
              <Text style={{ fontWeight:600 }}>
                {overallStatus==='running' ? 'Validation in progress…' : overallStatus==='passed' ? 'All stages passed — code is ready to push' : overallStatus==='failed' ? 'Validation failed — review errors below' : 'Validation completed with warnings'}
              </Text>
              {startedAt && <Text style={{ fontSize:11, color:'#7B9CC4' }}>Started: {new Date(startedAt).toLocaleTimeString()}</Text>}
            </Space>
          }
          style={{ marginBottom:16 }}
          showIcon
        />
      )}

      {/* KPI row */}
      <Row gutter={16} style={{ marginBottom:24 }}>
        {[
          { label:'Progress',  value:progress,      suffix:'%', color:'#0066FF' },
          { label:'Passed',    value:passedCount,   color:'#10B981' },
          { label:'Warnings',  value:warnCount,     color:'#F59E0B' },
          { label:'Failed',    value:failedCount,   color:'#EF4444' },
        ].map(k=>(
          <Col xs={12} sm={6} key={k.label}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:16 }}>
              <Text style={{ fontSize:10, color:'#7B9CC4', fontFamily:'monospace', display:'block' }}>{k.label.toUpperCase()}</Text>
              <Text style={{ fontSize:28, fontWeight:700, color:k.color, fontFamily:'monospace' }}>{k.value}{k.suffix||''}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Pipeline progress bar */}
      {overallStatus === 'running' && (
        <Card style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
          <Progress percent={progress} strokeColor='#0066FF' trailColor='#1A2845' status='active' />
        </Card>
      )}

      {/* Stage cards */}
      <Row gutter={[16,16]}>
        {stages.map((stage, idx) => (
          <Col xs={24} lg={12} key={stage.name}>
            <Card
              style={{ background:'#0D1525', border:`1px solid ${stage.status==='failed'?'#EF4444':stage.status==='warning'?'#F59E0B':stage.status==='success'?'#10B981':'#1A2845'}`, transition:'border-color 0.3s' }}
              bodyStyle={{ padding:16 }}
            >
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                <Space>
                  {STAGE_ICONS[stage.status]}
                  <Text style={{ fontFamily:'monospace', fontSize:13, color:'#E8F0FE', fontWeight:600 }}>{stage.name}</Text>
                </Space>
                <Space>
                  {stage.duration && <Text style={{ fontFamily:'monospace', fontSize:10, color:'#7B9CC4' }}>{stage.duration}ms</Text>}
                  <Tag color={STAGE_COLOR[stage.status]} style={{ fontFamily:'monospace', fontSize:10 }}>{stage.status.toUpperCase()}</Tag>
                </Space>
              </div>

              {/* Warnings */}
              {stage.warnings.length > 0 && (
                <div style={{ marginBottom:6 }}>
                  {stage.warnings.map((w,i)=>(
                    <div key={i} style={{ background:'#2A1F0A', border:'1px solid #F59E0B22', borderRadius:4, padding:'4px 8px', marginBottom:4 }}>
                      <Text style={{ fontFamily:'monospace', fontSize:11, color:'#F59E0B' }}>⚠ {w}</Text>
                    </div>
                  ))}
                </div>
              )}

              {/* Errors */}
              {stage.errors.length > 0 && (
                <div style={{ marginBottom:6 }}>
                  {stage.errors.map((e,i)=>(
                    <div key={i} style={{ background:'#1F0A0A', border:'1px solid #EF444422', borderRadius:4, padding:'4px 8px', marginBottom:4 }}>
                      <Text style={{ fontFamily:'monospace', fontSize:11, color:'#EF4444' }}>✗ {e}</Text>
                    </div>
                  ))}
                </div>
              )}

              {/* Logs */}
              {stage.logs.length > 0 && (
                <Collapse ghost items={[{ key:'logs', label:<Text style={{ fontSize:11, color:'#7B9CC4' }}>View Logs ({stage.logs.length} lines)</Text>, children:(
                  <pre style={{ fontFamily:'monospace', fontSize:10, color:'#00C4A0', background:'#111C30', padding:10, borderRadius:4, maxHeight:180, overflow:'auto', margin:0, lineHeight:1.7 }}>
                    {stage.logs.join('\n')}
                  </pre>
                )}]} />
              )}

              {stage.status === 'pending' && <Text style={{ fontFamily:'monospace', fontSize:11, color:'#3D5A80' }}>Waiting for previous stage…</Text>}
              {stage.status === 'running' && (
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <LoadingOutlined style={{ color:'#0066FF' }} />
                  <Text style={{ fontFamily:'monospace', fontSize:11, color:'#0066FF' }}>Running…</Text>
                </div>
              )}
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}
