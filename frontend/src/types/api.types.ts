// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface LoginRequest  { email: string; password: string; mfa_code?: string; }
export interface LoginResponse { access_token: string; refresh_token?: string; mfa_required?: boolean; }
export interface UserProfile   { id: string; email: string; first_name: string; last_name: string; roles: string[]; }

// ─── Cloud Connections ────────────────────────────────────────────────────────
export type CloudProvider = 'aws' | 'azure' | 'gcp';
export interface CloudConnection {
  id: string; name: string; provider: CloudProvider;
  status: 'connected' | 'error' | 'pending' | 'not_tested';
  region?: string; account_id?: string; last_tested_at?: string;
  role_arn?: string; tenant_id?: string; subscription_id?: string; project_id?: string;
}
export interface CloudConnectionCreate {
  name: string; provider: CloudProvider; role_arn?: string;
  tenant_id?: string; subscription_id?: string;
  client_id?: string; project_id?: string; workload_pool?: string;
}
export interface ConnectionTestResult { success: boolean; message: string; details?: Record<string,string>; }

// ─── Integrations ─────────────────────────────────────────────────────────────
export type IntegrationCategory = 'scm' | 'itsm' | 'sast' | 'dast' | 'vulnerability' | 'terraform_security';
export interface Integration {
  id: string; name: string; tool: string; category: IntegrationCategory;
  status: 'connected' | 'error' | 'not_configured'; enabled: boolean;
  url?: string; last_tested_at?: string;
}
export interface IntegrationCreate { name: string; tool: string; category: IntegrationCategory; url?: string; credentials: Record<string,string>; }

// ─── SCM ──────────────────────────────────────────────────────────────────────
export type ScmProvider = 'github' | 'gitlab' | 'bitbucket' | 'azure_devops' | 'generic_git';
export interface ScmConnection { id: string; name: string; provider: ScmProvider; url: string; status: string; default_namespace?: string; }
export interface ScmRepo { id: string; name: string; full_name: string; url: string; default_branch: string; }

// ─── ServiceNow ───────────────────────────────────────────────────────────────
export interface ServiceNowConfig { instance_url: string; client_id: string; enabled: boolean; last_tested_at?: string; }
export interface ChangeRequest { sys_id: string; number: string; state: string; approval: string; risk: string; short_description: string; opened_at: string; }

// ─── Terraform / IaC ─────────────────────────────────────────────────────────
export interface TerraformFile      { filename: string; desc: string; lines: number; }
export interface ComplianceGate     { label: string; status: 'PASS' | 'WARN' | 'FAIL'; findings: number; color?: string; }
export interface GenerateRequest    { blueprint?: string; provider: string; environment: string; cidr?: string; resources?: string[]; parameters?: Record<string,unknown>; compliance_frameworks?: string[]; }
export interface GenerateResponse   { status: string; message: string; job_id: string; files: string[]; compliance_gates: ComplianceGate[]; estimated_lines: number; warnings?: string[]; }
export interface PushToScmRequest   { scm_connection_id?: string; repo_name: string; branch: string; namespace?: string; blueprint?: string; provider?: string; environment?: string; }
export interface PushToScmResponse  { status: string; message: string; repository_url?: string; commit_id?: string; branch?: string; files_pushed?: string[]; instructions?: string[]; }

// ─── Landing Zones ────────────────────────────────────────────────────────────
export interface LandingZone { id: string; name: string; provider: string; region: string; environment: string; status: string; cidr_block?: string; drift_detected?: boolean; blueprint?: string; created_at: string; }
export interface LandingZoneCreate { name: string; provider: string; blueprint: string; environment: string; region: string; cidr_block: string; identity_provider?: string; compliance_frameworks?: string[]; }

// ─── Pipelines ────────────────────────────────────────────────────────────────
export interface Pipeline { id: string; name: string; status: string; environment: string; stages: PipelineStage[]; created_at: string; }
export interface PipelineStage { name: string; status: string; duration?: number; }

// ─── Compliance ───────────────────────────────────────────────────────────────
export interface Finding { id: string; title: string; severity: string; resource: string; framework: string; status: string; cloud: string; env: string; age: string; }
export interface ComplianceScore { overall: number; frameworks: Record<string,number>; }

// ─── Audit ────────────────────────────────────────────────────────────────────
export interface AuditEvent { id: string; time: string; actor: string; action: string; result: string; ip: string; event_type: string; }

// ─── FinOps ───────────────────────────────────────────────────────────────────
export interface FinOpsSummary { total_spend: number; budget: number; savings_opportunities: number; top_services: {name:string; spend:number}[]; }

// ─── Cloud Discovery ──────────────────────────────────────────────────────────
export type ResourceCategory = 'networking' | 'compute' | 'storage' | 'database' | 'security' | 'containers';
export type DiscoveryStatus  = 'discovered' | 'unmanaged' | 'drifted' | 'orphaned' | 'compliant';

export interface DiscoveredResource {
  id: string; cloud: string; region: string; account_id: string;
  category: ResourceCategory; resource_type: string; name: string; arn_or_id: string;
  status: DiscoveryStatus; tags: Record<string,string>;
  cost_monthly?: number; created_at?: string; last_seen: string;
  managed_by_iac: boolean; drift_score?: number; config?: Record<string,any>;
}
export interface DiscoveryScan {
  scan_id: string; status: 'running' | 'completed' | 'failed';
  started_at: string; completed_at?: string;
  total_resources: number; new_resources: number;
  drifted: number; unmanaged: number; clouds: string[];
}

// ─── CMDB ─────────────────────────────────────────────────────────────────────
export interface CmdbAsset {
  id: string; name: string; asset_type: string; cloud: string; region: string;
  environment: string; owner: string; team: string; cost_center: string;
  status: 'active' | 'decommissioned' | 'pending'; tags: Record<string,string>;
  dependencies: string[]; last_scanned: string; config_item_id?: string;
  servicenow_ci_id?: string; compliance_status: string;
}
export interface CmdbRelationship { from_id: string; to_id: string; relation_type: string; }

// ─── Tag Governance ───────────────────────────────────────────────────────────
export interface TagPolicy {
  id: string; name: string; description: string; enabled: boolean;
  required_tags: TagRule[]; optional_tags: TagRule[];
  clouds: string[]; resource_types: string[]; enforcement: 'audit' | 'enforce' | 'remediate';
  violations_count: number; created_at: string;
}
export interface TagRule { key: string; allowed_values?: string[]; regex?: string; required: boolean; }
export interface TagViolation {
  id: string; policy_id: string; resource_id: string; resource_type: string;
  cloud: string; region: string; missing_tags: string[]; invalid_tags: Record<string,string>;
  severity: string; status: 'open' | 'remediated' | 'suppressed'; discovered_at: string;
}
export interface TagComplianceScore { overall: number; by_cloud: Record<string,number>; by_team: Record<string,number>; }

// ─── Enhanced FinOps ──────────────────────────────────────────────────────────
export interface CostAnomaly { id: string; service: string; cloud: string; date: string; expected: number; actual: number; variance_pct: number; status: 'open'|'acknowledged'|'resolved'; }
export interface SavingsRecommendation { id: string; type: string; resource_id: string; cloud: string; description: string; monthly_savings: number; effort: 'low'|'medium'|'high'; status: string; }
export interface CostAllocation { team: string; cost_center: string; cloud: string; mtd_spend: number; budget: number; forecast: number; tags: Record<string,string>; }
export interface Showback { environment: string; cloud: string; service: string; spend: number; allocated_to: string; }

// ─── Reports ─────────────────────────────────────────────────────────────────
export interface Report {
  id: string; name: string; type: string; format: 'pdf'|'csv'|'json'|'xlsx';
  status: 'ready'|'generating'|'failed'|'scheduled';
  created_at: string; size_kb?: number; schedule?: string;
}
export interface ReportTemplate { id: string; name: string; description: string; sections: string[]; }
