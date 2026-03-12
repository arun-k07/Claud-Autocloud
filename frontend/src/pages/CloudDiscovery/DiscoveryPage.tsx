import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Typography, Space, Row, Col, Tabs, Badge, Alert, Statistic, Select, Tooltip, message } from 'antd';
import { SyncOutlined, ReloadOutlined, WarningOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { scanCloud, fetchResources, fetchOrphans, fetchMissingTags, fetchUnmanaged, fetchSummary } from '../../store/slices/discoverySlice';

const { Title, Text } = Typography;

const CLOUD_COLOR: Record<string,string> = { aws:'orange', azure:'blue', gcp:'green' };
const RESOURCE_TYPE_COLOR: Record<string,string> = {
  compute:'cyan', database:'purple', networking:'blue', storage:'orange',
  kubernetes:'green', load_balancer:'geekblue',
};

export default function DiscoveryPage() {
  const dispatch  = useAppDispatch();
  const { resources, orphans, missingTags, unmanaged, summary, scanning, status } = useAppSelector(s => s.discovery);
  const [selectedCloud, setSelectedCloud] = useState('');

  useEffect(() => {
    dispatch(fetchResources({}));
    dispatch(fetchOrphans());
    dispatch(fetchMissingTags());
    dispatch(fetchUnmanaged());
    dispatch(fetchSummary());
  }, [dispatch]);

  const handleScan = async () => {
    const r = await dispatch(scanCloud(selectedCloud || undefined));
    if (scanCloud.fulfilled.match(r)) {
      message.success('Cloud discovery scan started');
      setTimeout(() => { dispatch(fetchResources({})); dispatch(fetchSummary()); dispatch(fetchOrphans()); dispatch(fetchMissingTags()); dispatch(fetchUnmanaged()); }, 2000);
    } else { message.error('Scan failed'); }
  };

  const resourceColumns = [
    { title:'Resource ID', dataIndex:'resource_id', render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#E8F0FE' }}>{v}</Text> },
    { title:'Type',        dataIndex:'resource_type', render:(v:string)=><Tag color={RESOURCE_TYPE_COLOR[v]||'default'} style={{ fontFamily:'monospace', fontSize:10 }}>{v?.toUpperCase()}</Tag> },
    { title:'Cloud',       dataIndex:'cloud',         render:(v:string)=><Tag color={CLOUD_COLOR[v]||'default'}>{v?.toUpperCase()}</Tag> },
    { title:'Region',      dataIndex:'region',        render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4' }}>{v}</Text> },
    { title:'Owner',       dataIndex:'owner',         render:(v:string)=><Text style={{ fontSize:12 }}>{v||'Unassigned'}</Text> },
    { title:'CMDB',        dataIndex:'cmdb_registered', render:(v:boolean)=><Badge status={v?'success':'error'} text={<Text style={{ fontSize:11 }}>{v?'Registered':'Not Registered'}</Text>} /> },
    { title:'IaC Managed', dataIndex:'iac_managed',   render:(v:boolean)=><Badge status={v?'success':'warning'} text={<Text style={{ fontSize:11 }}>{v?'Managed':'Unmanaged'}</Text>} /> },
    { title:'Tags',        dataIndex:'missing_tags',  render:(v:string[])=>v?.length>0?<Tag color="error">{v.length} missing</Tag>:<Tag color="success">Complete</Tag> },
  ];

  const orphanColumns = [
    { title:'Resource ID', dataIndex:'resource_id', render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#EF4444' }}>{v}</Text> },
    { title:'Type',        dataIndex:'resource_type', render:(v:string)=><Tag color={RESOURCE_TYPE_COLOR[v]||'error'} style={{ fontFamily:'monospace', fontSize:10 }}>{v?.toUpperCase()}</Tag> },
    { title:'Cloud',       dataIndex:'cloud',         render:(v:string)=><Tag color={CLOUD_COLOR[v]||'default'}>{v?.toUpperCase()}</Tag> },
    { title:'Region',      dataIndex:'region',        render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4' }}>{v}</Text> },
    { title:'Issue',       dataIndex:'issue',         render:(v:string)=><Text style={{ color:'#F59E0B', fontSize:12 }}>{v}</Text> },
    { title:'Age (days)',  dataIndex:'age_days',      render:(v:number)=><Tag color={v>90?'error':v>30?'warning':'default'}>{v} days</Tag> },
  ];

  const tagColumns = [
    { title:'Resource ID',   dataIndex:'resource_id',   render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#E8F0FE' }}>{v}</Text> },
    { title:'Cloud',         dataIndex:'cloud',         render:(v:string)=><Tag color={CLOUD_COLOR[v]||'default'}>{v?.toUpperCase()}</Tag> },
    { title:'Missing Tags',  dataIndex:'missing_tags',  render:(v:string[])=>(v||[]).map(t=><Tag key={t} color="error" style={{ fontFamily:'monospace', fontSize:10 }}>{t}</Tag>) },
    { title:'Present Tags',  dataIndex:'present_tags',  render:(v:Record<string,string>)=>Object.entries(v||{}).slice(0,4).map(([k,vv])=><Tag key={k} style={{ fontSize:10 }}>{k}={vv}</Tag>) },
  ];

  const tabItems = [
    {
      key: 'all',
      label: <Space><Text style={{ fontFamily:'monospace', fontSize:12 }}>ALL RESOURCES</Text><Badge count={resources.length} showZero /></Space>,
      children: (
        <Table dataSource={resources} columns={resourceColumns} rowKey={(r:any,i:any)=>`${r.resource_id}-${i}`}
          loading={status==='loading'} size="middle" pagination={{ pageSize:20 }} />
      ),
    },
    {
      key: 'orphans',
      label: <Space><WarningOutlined style={{ color:'#EF4444' }}/><Text style={{ fontFamily:'monospace', fontSize:12 }}>ORPHANS</Text><Badge count={orphans.length} color="#EF4444" showZero /></Space>,
      children: (
        <>
          {orphans.length > 0 && <Alert type="error" message={`${orphans.length} orphaned resources detected. These incur cost and pose security risk.`} showIcon style={{ marginBottom:12 }} />}
          <Table dataSource={orphans} columns={orphanColumns} rowKey={(r:any,i:any)=>`${r.resource_id}-${i}`} size="middle" pagination={{ pageSize:20 }} />
        </>
      ),
    },
    {
      key: 'missing_tags',
      label: <Space><ExclamationCircleOutlined style={{ color:'#F59E0B' }}/><Text style={{ fontFamily:'monospace', fontSize:12 }}>MISSING TAGS</Text><Badge count={missingTags.length} color="#F59E0B" showZero /></Space>,
      children: (
        <>
          {missingTags.length > 0 && <Alert type="warning" message={`${missingTags.length} resources are missing mandatory tags. This affects cost attribution and compliance.`} showIcon style={{ marginBottom:12 }} />}
          <Table dataSource={missingTags} columns={tagColumns} rowKey={(r:any,i:any)=>`${r.resource_id}-${i}`} size="middle" pagination={{ pageSize:20 }} />
        </>
      ),
    },
    {
      key: 'unmanaged',
      label: <Space><Text style={{ fontFamily:'monospace', fontSize:12 }}>UNMANAGED</Text><Badge count={unmanaged.length} color="#7B9CC4" showZero /></Space>,
      children: (
        <>
          {unmanaged.length > 0 && <Alert type="info" message={`${unmanaged.length} resources exist outside of IaC management. Consider importing them into Terraform.`} showIcon style={{ marginBottom:12 }} />}
          <Table dataSource={unmanaged} columns={resourceColumns} rowKey={(r:any,i:any)=>`${r.resource_id}-${i}`} size="middle" pagination={{ pageSize:20 }} />
        </>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>Cloud Discovery</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>Scan · inventory · orphan detection · tagging compliance</Text>
        </div>
        <Space>
          <Select value={selectedCloud||'all'} onChange={v=>setSelectedCloud(v==='all'?'':v)} style={{ width:140 }}
            options={[{value:'all',label:'All Clouds'},{value:'aws',label:'AWS'},{value:'azure',label:'Azure'},{value:'gcp',label:'GCP'}]} />
          <Button type="primary" icon={<SyncOutlined spin={scanning}/>} onClick={handleScan} loading={scanning}>
            {scanning ? 'Scanning…' : 'Run Discovery Scan'}
          </Button>
          <Button icon={<ReloadOutlined/>} onClick={()=>{ dispatch(fetchResources({})); dispatch(fetchSummary()); }}>Refresh</Button>
        </Space>
      </div>

      {/* Summary */}
      <Row gutter={16} style={{ marginBottom:24 }}>
        {[
          { label:'Total Resources',  value: summary?.total_resources   ?? resources.length, color:'#E8F0FE' },
          { label:'Orphaned',         value: summary?.orphaned          ?? orphans.length,    color:'#EF4444' },
          { label:'Missing Tags',     value: summary?.missing_tags      ?? missingTags.length,color:'#F59E0B' },
          { label:'Unmanaged by IaC', value: summary?.unmanaged         ?? unmanaged.length,  color:'#7B9CC4' },
          { label:'CMDB Registered',  value: summary?.cmdb_registered   ?? 0,                 color:'#10B981' },
          { label:'Last Scan',        value: summary?.last_scan_at ? new Date(summary.last_scan_at).toLocaleTimeString() : 'Never', color:'#7B9CC4' },
        ].map(k=>(
          <Col xs={12} sm={4} key={k.label}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:12 }}>
              <Text style={{ fontSize:9, color:'#7B9CC4', fontFamily:'monospace', display:'block', textTransform:'uppercase' }}>{k.label}</Text>
              <Text style={{ fontSize:18, fontWeight:700, color:k.color, fontFamily:'monospace' }}>{k.value}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Tabs items={tabItems} />
      </Card>
    </div>
  );
}
