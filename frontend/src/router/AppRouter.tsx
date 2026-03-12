import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector } from '../hooks';
import AppLayout from '../components/Layout/AppLayout';

// ── Auth ──────────────────────────────────────────────────────────────────────
import LoginPage                  from '../pages/Login/LoginPage';

// ── Dashboard ─────────────────────────────────────────────────────────────────
import DashboardPage              from '../pages/Dashboard/DashboardPage';

// ── Landing Zones ─────────────────────────────────────────────────────────────
import LandingZoneListPage        from '../pages/LandingZones/LandingZoneListPage';
import LandingZoneCreatePage      from '../pages/LandingZones/LandingZoneCreatePage';
import LandingZoneDetailPage      from '../pages/LandingZones/LandingZoneDetailPage';

// ── IaC Generator ─────────────────────────────────────────────────────────────
import IaCGeneratorPage           from '../pages/IaCGenerator/IaCGeneratorPage';
import IaCPreviewPage             from '../pages/IaCGenerator/IaCPreviewPage';
import IaCPushPage                from '../pages/IaCGenerator/IaCPushPage';
import ValidationResultsPage      from '../pages/ValidationPipeline/ValidationResultsPage';

// ── CI/CD ─────────────────────────────────────────────────────────────────────
import CiCDPipelinesPage          from '../pages/CiCDPipelines/CiCDPipelinesPage';
import PipelinesPage              from '../pages/Pipelines/PipelinesPage';

// ── Cloud Inventory ───────────────────────────────────────────────────────────
import DiscoveryPage              from '../pages/CloudDiscovery/DiscoveryPage';
import CmdbPage                   from '../pages/CMDB/CmdbPage';
import IpamPage                   from '../pages/Network/IpamPage';

// ── Governance ────────────────────────────────────────────────────────────────
import CompliancePage             from '../pages/Compliance/CompliancePage';
import TagGovernancePage          from '../pages/TagGovernance/TagGovernancePage';
import AuditPage                  from '../pages/Audit/AuditPage';

// ── FinOps & Reports ──────────────────────────────────────────────────────────
import FinOpsDashboardPage        from '../pages/FinOps/FinOpsDashboardPage';
import ReportsPage                from '../pages/Reports/ReportsPage';

// ── Identity ──────────────────────────────────────────────────────────────────
import RbacPage                   from '../pages/RBAC/RbacPage';

// ── Settings ──────────────────────────────────────────────────────────────────
import CloudConnectionsPage       from '../pages/Settings/CloudConnectionsPage';
import CloudConnectionCreatePage  from '../pages/Settings/CloudConnectionCreatePage';
import CloudConnectionDetailPage  from '../pages/Settings/CloudConnectionDetailPage';
import IntegrationsPage           from '../pages/Settings/IntegrationsPage';
import ScmPage                    from '../pages/Settings/ScmPage';
import ServiceNowPage             from '../pages/Settings/ServiceNowPage';
import SecurityToolsPage          from '../pages/Settings/SecurityToolsPage';
import NotificationsPage          from '../pages/Settings/NotificationsPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAppSelector(s => s.auth.token);
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        {/* Dashboard */}
        <Route path="/"                                           element={<DashboardPage />} />

        {/* Landing Zones */}
        <Route path="/landing-zones"                              element={<LandingZoneListPage />} />
        <Route path="/landing-zones/create"                       element={<LandingZoneCreatePage />} />
        <Route path="/landing-zones/:id"                          element={<LandingZoneDetailPage />} />

        {/* IaC Generator + Validation */}
        <Route path="/iac-generator"                              element={<IaCGeneratorPage />} />
        <Route path="/iac-generator/configure"                    element={<IaCGeneratorPage />} />
        <Route path="/iac-generator/testing-results"              element={<ValidationResultsPage />} />
        <Route path="/iac-generator/preview"                      element={<IaCPreviewPage />} />
        <Route path="/iac-generator/push"                         element={<IaCPushPage />} />

        {/* CI/CD */}
        <Route path="/cicd/pipelines"                             element={<CiCDPipelinesPage />} />
        <Route path="/pipelines"                                  element={<PipelinesPage />} />

        {/* Cloud Inventory */}
        <Route path="/cloud/discovery"                            element={<DiscoveryPage />} />
        <Route path="/cmdb"                                       element={<CmdbPage />} />
        <Route path="/network/ipam"                               element={<IpamPage />} />

        {/* Governance */}
        <Route path="/compliance"                                 element={<CompliancePage />} />
        <Route path="/tagging"                                    element={<TagGovernancePage />} />
        <Route path="/audit"                                      element={<AuditPage />} />

        {/* FinOps & Reports */}
        <Route path="/finops"                                     element={<FinOpsDashboardPage />} />
        <Route path="/finops/dashboard"                           element={<FinOpsDashboardPage />} />
        <Route path="/reports"                                    element={<ReportsPage />} />

        {/* Identity */}
        <Route path="/rbac"                                       element={<RbacPage />} />

        {/* Settings */}
        <Route path="/settings/cloud-connections"                 element={<CloudConnectionsPage />} />
        <Route path="/settings/cloud-connections/new"             element={<CloudConnectionCreatePage />} />
        <Route path="/settings/cloud-connections/:id"             element={<CloudConnectionDetailPage />} />
        <Route path="/settings/integrations"                      element={<IntegrationsPage />} />
        <Route path="/settings/integrations/scm"                  element={<ScmPage />} />
        <Route path="/settings/integrations/servicenow"           element={<ServiceNowPage />} />
        <Route path="/settings/integrations/security"             element={<SecurityToolsPage />} />
        <Route path="/settings/notifications"                     element={<NotificationsPage />} />

        {/* Catch-all */}
        <Route path="*"                                           element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
