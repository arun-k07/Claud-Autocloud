import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Button, Space, Typography, Badge, theme } from 'antd';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  DashboardOutlined, CloudOutlined, ThunderboltOutlined, SafetyOutlined,
  AuditOutlined, DollarOutlined, TeamOutlined, SettingOutlined, BranchesOutlined,
  ApiOutlined, GlobalOutlined, LogoutOutlined, UserOutlined, BellOutlined,
  DeploymentUnitOutlined, DatabaseOutlined, SearchOutlined, PlayCircleOutlined,
  CodeOutlined, TagsOutlined, MailOutlined, BarChartOutlined, ApartmentOutlined,
  ClusterOutlined, FileSearchOutlined, MonitorOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { logoutThunk } from '../../store/slices/authSlice';

const { Sider, Header, Content } = Layout;
const { Text } = Typography;

const NAV_ITEMS: any[] = [
  { key:'/', icon:<DashboardOutlined />, label:'Command Center' },

  { key:'infra', icon:<DeploymentUnitOutlined />, label:'Infrastructure', children:[
    { key:'/landing-zones',        icon:<GlobalOutlined />,        label:'Landing Zones' },
    { key:'/landing-zones/create', icon:<CloudOutlined />,         label:'Create Landing Zone' },
    { key:'/iac-generator',        icon:<ThunderboltOutlined />,   label:'IaC Generator' },
    { key:'/iac-generator/testing-results', icon:<PlayCircleOutlined />, label:'Validation Pipeline' },
    { key:'/iac-generator/preview', icon:<CodeOutlined />,         label:'Preview & Download' },
    { key:'/iac-generator/push',    icon:<BranchesOutlined />,     label:'Push to SCM' },
  ]},

  { key:'cicd', icon:<BranchesOutlined />, label:'CI/CD', children:[
    { key:'/cicd/pipelines',  icon:<MonitorOutlined />,  label:'All Pipelines' },
    { key:'/pipelines',       icon:<ClusterOutlined />,  label:'Platform Pipelines' },
  ]},

  { key:'cloud', icon:<SearchOutlined />, label:'Cloud Inventory', children:[
    { key:'/cloud/discovery',       icon:<FileSearchOutlined />, label:'Discovery & Scan' },
    { key:'/cmdb',                  icon:<DatabaseOutlined />,   label:'CMDB' },
    { key:'/network/ipam',          icon:<ApartmentOutlined />,    label:'IPAM Manager' },
  ]},

  { key:'governance', icon:<SafetyOutlined />, label:'Governance', children:[
    { key:'/compliance',            icon:<SafetyOutlined />,   label:'Compliance & Risk' },
    { key:'/tagging',               icon:<TagsOutlined />,     label:'Tagging Governance' },
    { key:'/audit',                 icon:<AuditOutlined />,    label:'Audit Logs' },
  ]},

  { key:'/finops/dashboard',  icon:<DollarOutlined />,  label:'FinOps & Cost' },
  { key:'/reports',           icon:<BarChartOutlined />, label:'Reports' },
  { key:'/rbac',              icon:<TeamOutlined />,    label:'Identity & RBAC' },

  { key:'settings', icon:<SettingOutlined />, label:'Settings', children:[
    { key:'/settings/cloud-connections',         icon:<CloudOutlined />,      label:'Cloud Connections' },
    { key:'/settings/integrations',              icon:<ApiOutlined />,        label:'All Integrations' },
    { key:'/settings/integrations/scm',          icon:<BranchesOutlined />,   label:'SCM' },
    { key:'/settings/integrations/servicenow',   icon:<DatabaseOutlined />,   label:'ServiceNow' },
    { key:'/settings/integrations/security',     icon:<SafetyOutlined />,     label:'Security Tools' },
    { key:'/settings/notifications',             icon:<MailOutlined />,       label:'Notifications' },
  ]},
];

export default function AppLayout() {
  const dispatch   = useAppDispatch();
  const navigate   = useNavigate();
  const location   = useLocation();
  const user       = useAppSelector(s => s.auth.user);
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await dispatch(logoutThunk());
    navigate('/login');
  };

  const userMenu = {
    items: [
      { key:'profile', label:'Profile',  icon:<UserOutlined /> },
      { key:'logout',  label:'Sign Out', icon:<LogoutOutlined />, danger: true },
    ],
    onClick: ({ key }: { key: string }) => { if (key === 'logout') handleLogout(); },
  };

  const initials = user ? ((user.first_name?.[0] || '') + (user.last_name?.[0] || '')).toUpperCase() : 'PA';

  // Find all open sub-menu keys based on current path
  const defaultOpenKeys = ['infra','cicd','cloud','governance','settings'];

  return (
    <Layout style={{ minHeight:'100vh', background:'#080C14' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed}
        width={240} collapsedWidth={64}
        style={{ background:'#0D1525', borderRight:'1px solid #1A2845', position:'fixed', height:'100vh', zIndex:100, overflow:'auto' }}>

        {/* Logo */}
        <div style={{ padding: collapsed?'16px 8px':'16px 20px', borderBottom:'1px solid #1A2845', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:32, height:32, background:'linear-gradient(135deg,#0066FF,#00C4A0)', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, fontFamily:'monospace', fontWeight:700, color:'#fff', fontSize:13 }}>CP</div>
          {!collapsed && <Text style={{ fontFamily:'monospace', fontWeight:700, fontSize:14, color:'#E8F0FE', letterSpacing:'0.05em' }}>CloudPlatform</Text>}
        </div>

        <Menu
          mode="inline" theme="dark"
          selectedKeys={[location.pathname]}
          defaultOpenKeys={defaultOpenKeys}
          items={NAV_ITEMS}
          onClick={({ key }) => { if (key.startsWith('/')) navigate(key); }}
          style={{ background:'transparent', border:'none', marginTop:8 }}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 64 : 240, transition:'all 0.2s', background:'#080C14' }}>
        <Header style={{ background:'#0D1525', borderBottom:'1px solid #1A2845', padding:'0 24px', display:'flex', alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, zIndex:99 }}>
          <Space>
            <Badge dot color="#10B981">
              <Text style={{ fontFamily:'monospace', fontSize:10, color:'#3D5A80', letterSpacing:'0.1em' }}>
                ALL SYSTEMS OPERATIONAL
              </Text>
            </Badge>
          </Space>
          <Space>
            <Button type="text" icon={<BellOutlined style={{ color:'#7B9CC4' }} />} />
            <Dropdown menu={userMenu} placement="bottomRight">
              <Space style={{ cursor:'pointer' }}>
                <Avatar style={{ background:'linear-gradient(135deg,#0066FF,#00C4A0)', fontSize:12, fontWeight:700 }}>
                  {initials}
                </Avatar>
                {!collapsed && <Text style={{ color:'#E8F0FE', fontSize:13 }}>{user?.first_name || 'Admin'}</Text>}
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ padding:24, minHeight:'calc(100vh - 64px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
