import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Form, Input, Select, Typography, Space, Row, Col, Progress, Alert, Popconfirm, message, Statistic, Divider } from 'antd';
import { PlusOutlined, DeleteOutlined, ReloadOutlined, SearchOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { fetchBlocks, createBlock, deleteBlock, fetchUtilization, suggestCIDR, allocateCIDR } from '../../store/slices/ipamSlice';

const { Title, Text } = Typography;

const ENV_COLORS: Record<string,string> = { production:'error', staging:'warning', development:'success', shared:'processing' };

export default function IpamPage() {
  const dispatch    = useAppDispatch();
  const { blocks, utilization, suggestion, status } = useAppSelector(s => s.ipam);
  const [form]      = Form.useForm();
  const [sugForm]   = Form.useForm();
  const [showAdd, setShowAdd]       = useState(false);
  const [adding, setAdding]         = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [filterEnv, setFilterEnv]   = useState('');

  useEffect(() => { dispatch(fetchBlocks({})); dispatch(fetchUtilization()); }, [dispatch]);

  const handleAdd = async (vals: any) => {
    setAdding(true);
    const r = await dispatch(createBlock(vals));
    if (createBlock.fulfilled.match(r)) {
      message.success('CIDR block registered'); form.resetFields(); setShowAdd(false);
      dispatch(fetchBlocks({})); dispatch(fetchUtilization());
    } else { message.error(r.payload as string || 'Failed'); }
    setAdding(false);
  };

  const handleDelete = async (id: string) => {
    const r = await dispatch(deleteBlock(id));
    if (deleteBlock.fulfilled.match(r)) { message.success('Block removed'); dispatch(fetchBlocks({})); }
    else message.error('Delete failed');
  };

  const handleSuggest = async (vals: any) => {
    setSuggesting(true);
    await dispatch(suggestCIDR({ pl: Number(vals.prefix_length), env: vals.environment }));
    setSuggesting(false);
  };

  const handleAllocate = async () => {
    if (!suggestion) return;
    const vals = sugForm.getFieldsValue();
    const r = await dispatch(allocateCIDR({ cidr: suggestion, purpose: vals.purpose || 'VPC', environment: vals.environment, project: vals.project || '' }));
    if (allocateCIDR.fulfilled.match(r)) { message.success(`Allocated ${suggestion}`); dispatch(fetchBlocks({})); dispatch(fetchUtilization()); }
    else message.error('Allocation failed');
  };

  const filtered = filterEnv ? blocks.filter(b => b.environment === filterEnv) : blocks;

  const columns = [
    { title:'CIDR Block',  dataIndex:'cidr',        render:(v:string)=><Text style={{ fontFamily:'monospace', fontWeight:700, color:'#E8F0FE' }}>{v}</Text> },
    { title:'Purpose',     dataIndex:'purpose',     render:(v:string)=><Text style={{ fontSize:12, color:'#C8D5EA' }}>{v}</Text> },
    { title:'Environment', dataIndex:'environment', render:(v:string)=><Tag color={ENV_COLORS[v]||'default'}>{(v||'').toUpperCase()}</Tag> },
    { title:'Project',     dataIndex:'project',     render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4' }}>{v||'—'}</Text> },
    { title:'Utilisation', dataIndex:'utilization', render:(v:number)=>(
      <Progress percent={v||0} size="small" strokeColor={v>85?'#EF4444':v>65?'#F59E0B':'#10B981'} trailColor='#1A2845' style={{ width:100 }} />
    )},
    { title:'Status',      dataIndex:'status',      render:(v:string)=><Tag color={v==='reserved'?'warning':v==='allocated'?'processing':'success'}>{(v||'free').toUpperCase()}</Tag> },
    { title:'IPs Free',    dataIndex:'free_ips',    render:(v:number)=><Text style={{ fontFamily:'monospace', fontSize:12, color:v<10?'#EF4444':'#10B981' }}>{v?.toLocaleString()??'—'}</Text> },
    { title:'Actions',     key:'a', render:(_:any,r:any)=>(
      <Popconfirm title="Release this CIDR block?" onConfirm={()=>handleDelete(r.id)}>
        <Button size="small" danger icon={<DeleteOutlined/>} disabled={r.status==='allocated'} />
      </Popconfirm>
    )},
  ];

  const util = utilization || { total_blocks:blocks.length, allocated:0, free:blocks.length, total_ips:0, used_ips:0 };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>IPAM Manager</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>IP Address Management · conflict detection · auto-allocation</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined/>} onClick={()=>{ dispatch(fetchBlocks({})); dispatch(fetchUtilization()); }} loading={status==='loading'}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined/>} onClick={()=>setShowAdd(v=>!v)}>Register Block</Button>
        </Space>
      </div>

      {/* Stats */}
      <Row gutter={16} style={{ marginBottom:24 }}>
        {[
          { label:'Total Blocks',  value:util.total_blocks,  color:'#E8F0FE' },
          { label:'Allocated',     value:util.allocated,     color:'#0066FF' },
          { label:'Free',          value:util.free,          color:'#10B981' },
          { label:'Total IPs',     value:(util.total_ips||0).toLocaleString(), color:'#7B9CC4' },
          { label:'IPs Used',      value:(util.used_ips||0).toLocaleString(),  color:'#F59E0B' },
        ].map(k=>(
          <Col xs={12} sm={24/5} key={k.label}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:12 }}>
              <Text style={{ fontSize:9, color:'#7B9CC4', fontFamily:'monospace', display:'block', textTransform:'uppercase' }}>{k.label}</Text>
              <Text style={{ fontSize:22, fontWeight:700, color:k.color, fontFamily:'monospace' }}>{k.value}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      {/* CIDR Suggestion Panel */}
      <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>AUTO-ALLOCATE CIDR BLOCK</Text>}
        style={{ background:'#0D1525', border:'1px solid #1A2845', marginBottom:16 }}>
        <Form form={sugForm} layout="inline" onFinish={handleSuggest}>
          <Form.Item name="prefix_length" label="Prefix Length" initialValue={24} rules={[{required:true}]}>
            <Select style={{ width:100 }} options={[16,20,22,24,26,28].map(v=>({value:v,label:`/${v}`}))} />
          </Form.Item>
          <Form.Item name="environment" label="Environment" initialValue="production" rules={[{required:true}]}>
            <Select style={{ width:140 }} options={['production','staging','development','shared'].map(v=>({value:v,label:v}))} />
          </Form.Item>
          <Form.Item name="purpose" label="Purpose">
            <Input placeholder="VPC / Subnet" style={{ width:140, fontFamily:'monospace' }} />
          </Form.Item>
          <Form.Item name="project" label="Project">
            <Input placeholder="my-project" style={{ width:140, fontFamily:'monospace' }} />
          </Form.Item>
          <Button htmlType="submit" icon={<SearchOutlined/>} loading={suggesting}>Find Free Block</Button>
        </Form>

        {suggestion && (
          <Alert style={{ marginTop:12 }}
            type="success"
            message={<Space>
              <Text style={{ fontFamily:'monospace', fontWeight:700, color:'#10B981', fontSize:14 }}>{suggestion}</Text>
              <Text style={{ color:'#7B9CC4', fontSize:12 }}>is available with no conflicts</Text>
              <Button size="small" type="primary" icon={<ThunderboltOutlined/>} onClick={handleAllocate}>Allocate Now</Button>
            </Space>}
          />
        )}
      </Card>

      {/* Add form */}
      {showAdd && (
        <Card title={<Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>REGISTER NEW CIDR BLOCK</Text>}
          style={{ background:'#0D1525', border:'1px solid #0066FF', marginBottom:16 }}>
          <Form form={form} layout="inline" onFinish={handleAdd}>
            <Form.Item name="cidr" label="CIDR" rules={[{required:true,pattern:/^\d+\.\d+\.\d+\.\d+\/\d+$/,message:'e.g. 10.4.0.0/16'}]}>
              <Input placeholder="10.4.0.0/16" style={{ width:160, fontFamily:'monospace' }} />
            </Form.Item>
            <Form.Item name="purpose" label="Purpose" rules={[{required:true}]}>
              <Input placeholder="VPC / Subnet / Reserved" style={{ width:160, fontFamily:'monospace' }} />
            </Form.Item>
            <Form.Item name="environment" label="Environment" initialValue="production">
              <Select style={{ width:140 }} options={['production','staging','development','shared'].map(v=>({value:v,label:v}))} />
            </Form.Item>
            <Form.Item name="project" label="Project">
              <Input placeholder="project-name" style={{ width:140, fontFamily:'monospace' }} />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={adding}>Register</Button>
            <Button onClick={()=>setShowAdd(false)}>Cancel</Button>
          </Form>
        </Card>
      )}

      {/* Blocks table */}
      <Card title={<Space>
        <Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>IP BLOCKS</Text>
        {['','production','staging','development','shared'].map(e=>(
          <Button key={e||'all'} size="small" type={filterEnv===(e||'')?'primary':'default'} onClick={()=>setFilterEnv(e||'')}>{e||'All'}</Button>
        ))}
      </Space>} style={{ background:'#0D1525', border:'1px solid #1A2845' }}>
        <Table dataSource={filtered} columns={columns} rowKey="id" loading={status==='loading'} pagination={{ pageSize:25 }} size="middle" />
      </Card>
    </div>
  );
}
