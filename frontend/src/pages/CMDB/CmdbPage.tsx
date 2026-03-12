import React, { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Typography, Space, Row, Col, Select, Tabs, Badge, Popconfirm, message, Form, Input, Drawer } from 'antd';
import { ReloadOutlined, SyncOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { cmdbService } from '../../api/cmdb.service';

const { Title, Text } = Typography;

const CLOUD_COLORS: Record<string,string> = { aws:'orange', azure:'blue', gcp:'green' };
const ENV_COLORS:   Record<string,string> = { production:'error', staging:'warning', development:'success' };

export default function CmdbPage() {
  const [assets,  setAssets]   = useState<any[]>([]);
  const [stats,   setStats]    = useState<any>(null);
  const [loading, setLoading]  = useState(false);
  const [syncing, setSyncing]  = useState(false);
  const [filterCloud, setFilterCloud] = useState('');
  const [filterEnv,   setFilterEnv]   = useState('');
  const [editAsset,   setEditAsset]   = useState<any>(null);
  const [editForm]    = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [a, s] = await Promise.all([
        cmdbService.listAssets({ cloud: filterCloud || undefined, environment: filterEnv || undefined }),
        cmdbService.getStats(),
      ]);
      setAssets(a.data?.items || a.data || []);
      setStats(s.data);
    } catch { message.error('Failed to load CMDB data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filterCloud, filterEnv]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const r = await cmdbService.syncFromCloud();
      message.success(`CMDB sync complete — ${r.data.newly_registered} new assets registered`);
      load();
    } catch { message.error('Sync failed'); }
    finally { setSyncing(false); }
  };

  const handleEditSave = async (vals: any) => {
    if (!editAsset) return;
    try {
      await cmdbService.updateAsset(editAsset.id, vals);
      message.success('Asset updated');
      setEditAsset(null);
      load();
    } catch { message.error('Update failed'); }
  };

  const columns = [
    { title:'Resource ID',    dataIndex:'resource_id',    render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:11, color:'#E8F0FE' }}>{v}</Text> },
    { title:'Type',           dataIndex:'resource_type',  render:(v:string)=><Tag style={{ fontFamily:'monospace', fontSize:10 }}>{v?.replace('_',' ').toUpperCase()}</Tag> },
    { title:'Cloud',          dataIndex:'cloud_provider', render:(v:string)=><Tag color={CLOUD_COLORS[v]||'default'}>{v?.toUpperCase()}</Tag> },
    { title:'Environment',    dataIndex:'environment',    render:(v:string)=><Tag color={ENV_COLORS[v]||'default'}>{(v||'').toUpperCase()}</Tag> },
    { title:'Application',    dataIndex:'application',    render:(v:string)=><Text style={{ fontSize:12 }}>{v}</Text> },
    { title:'Owner',          dataIndex:'owner',          render:(v:string)=><Text style={{ fontSize:12, color:'#C8D5EA' }}>{v}</Text> },
    { title:'Deployed',       dataIndex:'deployment_date',render:(v:string)=><Text style={{ fontFamily:'monospace', fontSize:10, color:'#7B9CC4' }}>{v ? new Date(v).toLocaleDateString() : '—'}</Text> },
    { title:'Status',         dataIndex:'status',         render:(v:string)=><Badge status={v==='active'?'success':'default'} text={<Text style={{ fontSize:11 }}>{v?.toUpperCase()}</Text>} /> },
    { title:'IaC',            dataIndex:'terraform_resource', render:(v:string)=><Tag color={v?'success':'warning'} style={{ fontSize:10 }}>{v?'MANAGED':'UNMANAGED'}</Tag> },
    { title:'Actions', key:'a', render:(_:any,r:any)=>(
      <Button size="small" icon={<EditOutlined/>} onClick={()=>{ setEditAsset(r); editForm.setFieldsValue({ owner:r.owner, application:r.application, status:r.status }); }}>Edit</Button>
    )},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <Title level={3} style={{ margin:0, color:'#E8F0FE' }}>CMDB</Title>
          <Text style={{ color:'#7B9CC4', fontFamily:'monospace', fontSize:11 }}>Configuration Management Database — auto-registered via Terraform</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined/>} onClick={load} loading={loading}>Refresh</Button>
          <Button type="primary" icon={<SyncOutlined spin={syncing}/>} onClick={handleSync} loading={syncing}>
            Sync from Cloud
          </Button>
        </Space>
      </div>

      {/* Stats */}
      <Row gutter={16} style={{ marginBottom:24 }}>
        {[
          { label:'Total Assets',  value: stats?.total_assets ?? assets.length,   color:'#E8F0FE' },
          { label:'Active',        value: stats?.active ?? 0,                      color:'#10B981' },
          { label:'Decommissioned',value: stats?.decommissioned ?? 0,              color:'#7B9CC4' },
          { label:'AWS',           value: stats?.by_cloud?.aws ?? 0,               color:'#FF9900' },
          { label:'Azure',         value: stats?.by_cloud?.azure ?? 0,             color:'#0078D4' },
          { label:'GCP',           value: stats?.by_cloud?.gcp ?? 0,               color:'#34A853' },
        ].map(k=>(
          <Col xs={12} sm={4} key={k.label}>
            <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }} bodyStyle={{ padding:12 }}>
              <Text style={{ fontSize:9, color:'#7B9CC4', fontFamily:'monospace', display:'block', textTransform:'uppercase' }}>{k.label}</Text>
              <Text style={{ fontSize:22, fontWeight:700, color:k.color, fontFamily:'monospace' }}>{k.value}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Filters */}
      <Card style={{ background:'#0D1525', border:'1px solid #1A2845' }}
        title={<Space>
          <Text style={{color:'#E8F0FE',fontFamily:'monospace',fontSize:12}}>ASSETS</Text>
          <Select value={filterCloud||'all'} onChange={v=>setFilterCloud(v==='all'?'':v)} style={{ width:120 }}
            options={[{value:'all',label:'All Clouds'},{value:'aws',label:'AWS'},{value:'azure',label:'Azure'},{value:'gcp',label:'GCP'}]} />
          <Select value={filterEnv||'all'} onChange={v=>setFilterEnv(v==='all'?'':v)} style={{ width:140 }}
            options={[{value:'all',label:'All Envs'},{value:'production',label:'Production'},{value:'staging',label:'Staging'},{value:'development',label:'Development'}]} />
        </Space>}>
        <Table dataSource={assets} columns={columns} rowKey="id" loading={loading} size="middle" pagination={{ pageSize:20 }} />
      </Card>

      {/* Edit drawer */}
      <Drawer title="Edit CMDB Asset" open={!!editAsset} onClose={()=>setEditAsset(null)} width={420}>
        {editAsset && (
          <>
            <div style={{ marginBottom:16, padding:'10px 12px', background:'#111C30', borderRadius:4 }}>
              <Text style={{ fontFamily:'monospace', fontSize:11, color:'#7B9CC4', display:'block' }}>Resource ID</Text>
              <Text style={{ fontFamily:'monospace', fontSize:12, color:'#E8F0FE' }}>{editAsset.resource_id}</Text>
            </div>
            <Form form={editForm} layout="vertical" onFinish={handleEditSave}>
              <Form.Item name="owner" label="Owner" rules={[{required:true}]}>
                <Input style={{ fontFamily:'monospace' }} />
              </Form.Item>
              <Form.Item name="application" label="Application" rules={[{required:true}]}>
                <Input style={{ fontFamily:'monospace' }} />
              </Form.Item>
              <Form.Item name="status" label="Status">
                <Select options={['active','decommissioned','maintenance'].map(v=>({value:v,label:v}))} />
              </Form.Item>
              <Button type="primary" htmlType="submit" block>Save Changes</Button>
            </Form>
          </>
        )}
      </Drawer>
    </div>
  );
}
