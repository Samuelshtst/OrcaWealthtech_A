import type { AuthSessionUser } from '@/modules/auth/types/login';

export type HrisSandboxEnvironment = 'sandbox';

export type HrisIntegrationStatus = 'disconnected' | 'connected' | 'error';

export type HrisAuthMethod =
  | 'api_key'
  | 'bearer_token'
  | 'oauth2_client_credentials'
  | 'basic_auth';

export type HrisPayrollCycleSchedule =
  | 'monthly_25'
  | 'monthly_end'
  | 'biweekly'
  | 'manual_sandbox';

export type HrisSyncRunType = 'connection_test' | 'sandbox_sync';

export type HrisSyncRunStatus =
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'rejected_non_sandbox_data';

export type HrisSandboxApprovalStatus = 'pending' | 'approved' | 'suspended';

export type HrisAccessRole = 'company_admin' | 'integration_officer';

export type HrisPermissionScope = 'hris_sandbox_manage' | 'hris_sandbox_view';

export interface HrisAuthorizedCompanyOption {
  companyId: string;
  legalName: string;
  hrisSandboxApprovalStatus: HrisSandboxApprovalStatus;
  accessRole: HrisAccessRole;
  permissionScope: HrisPermissionScope;
}

export interface HrisSyncRunItem {
  id: string;
  integrationId: string;
  runType: HrisSyncRunType;
  environment: HrisSandboxEnvironment;
  status: HrisSyncRunStatus;
  isSimulatedData: boolean;
  recordsReceived: number;
  recordsAccepted: number;
  recordsRejected: number;
  safeErrorCode: string | null;
  sanitizedSummary: string | null;
  startedAt: string;
  completedAt: string | null;
  triggeredByName: string | null;
}

export interface HrisIntegrationItem {
  id: string;
  companyId: string;
  name: string;
  providerName: string;
  environment: HrisSandboxEnvironment;
  endpointUrl: string;
  authMethod: HrisAuthMethod;
  payrollCycleSchedule: HrisPayrollCycleSchedule;
  /** Penanda non-sensitif kredensial (contoh: ••••1234). Secret mentah tidak pernah dikirim ke klien. */
  credentialMaskedHint: string | null;
  status: HrisIntegrationStatus;
  lastTestedAt: string | null;
  lastSyncAt: string | null;
  lastErrorCode: string | null;
  lastErrorSummary: string | null;
  createdAt: string;
  updatedAt: string;
  syncRuns: HrisSyncRunItem[];
}

export interface HrisIntegrationWorkspaceData {
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
  company: {
    companyId: string;
    legalName: string;
    hrisSandboxApprovalStatus: HrisSandboxApprovalStatus;
    hrisSandboxApprovedAt: string | null;
    accessRole: HrisAccessRole;
    permissionScope: HrisPermissionScope;
    canManage: boolean;
  };
  organizations: HrisAuthorizedCompanyOption[];
  integrations: HrisIntegrationItem[];
  sandboxGuardrail: {
    environment: HrisSandboxEnvironment;
    isSimulatedOnly: true;
    allowsRealPayrollDeduction: false;
    allowsRealFinancialTransaction: false;
  };
}

export type HrisIntegrationInitialState =
  | {
      kind: 'ready';
      data: HrisIntegrationWorkspaceData;
    }
  | {
      kind: 'unauthorized_role';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    }
  | {
      kind: 'cross_org_forbidden';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    };

export type HrisIntegrationFormFieldName =
  | 'name'
  | 'providerName'
  | 'endpointUrl'
  | 'authMethod'
  | 'payrollCycleSchedule'
  | 'credential';

export type HrisIntegrationFieldErrors = Partial<
  Record<HrisIntegrationFormFieldName, string>
>;

export type HrisAuthFailure =
  | {
      ok: false;
      code: 'UNAUTHENTICATED';
      message: string;
    }
  | {
      ok: false;
      code: 'FORBIDDEN_NO_PERMISSION';
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    }
  | {
      ok: false;
      code: 'FORBIDDEN_ORG_SCOPE';
      message: string;
    };

export type LoadHrisIntegrationsResult =
  | {
      ok: true;
      data: HrisIntegrationWorkspaceData;
    }
  | HrisAuthFailure
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE';
      message: string;
    };

export type SaveAndTestHrisIntegrationResult =
  | {
      ok: true;
      integration: HrisIntegrationItem;
      syncRun: HrisSyncRunItem;
      connectionSucceeded: boolean;
      message: string;
      safeErrorCode?: string | null;
    }
  | HrisAuthFailure
  | {
      ok: false;
      code:
        | 'SANDBOX_NOT_APPROVED'
        | 'FORBIDDEN_READ_ONLY'
        | 'VALIDATION_ERROR'
        | 'NON_SANDBOX_REJECTED'
        | 'DUPLICATE_INTEGRATION_NAME'
        | 'VAULT_STORAGE_FAILED'
        | 'NOT_FOUND'
        | 'SERVICE_UNAVAILABLE';
      message: string;
      fieldErrors?: HrisIntegrationFieldErrors;
      canRetry?: boolean;
    };

export type RetestHrisConnectionResult =
  | {
      ok: true;
      integration: HrisIntegrationItem;
      syncRun: HrisSyncRunItem;
      connectionSucceeded: boolean;
      message: string;
      safeErrorCode?: string | null;
    }
  | HrisAuthFailure
  | {
      ok: false;
      code:
        | 'SANDBOX_NOT_APPROVED'
        | 'FORBIDDEN_READ_ONLY'
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'VAULT_UNAVAILABLE'
        | 'SERVICE_UNAVAILABLE';
      message: string;
      canRetry?: boolean;
    };

export type RunHrisSandboxSyncResult =
  | {
      ok: true;
      integration: HrisIntegrationItem;
      syncRun: HrisSyncRunItem;
      syncOutcome: 'succeeded' | 'failed' | 'rejected_non_sandbox_data';
      message: string;
      safeErrorCode?: string | null;
      canRetry?: boolean;
    }
  | HrisAuthFailure
  | {
      ok: false;
      code:
        | 'SANDBOX_NOT_APPROVED'
        | 'FORBIDDEN_READ_ONLY'
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'INTEGRATION_NOT_CONNECTED'
        | 'NON_SANDBOX_REJECTED'
        | 'SERVICE_UNAVAILABLE';
      message: string;
      canRetry?: boolean;
    };

export type DisconnectHrisIntegrationResult =
  | {
      ok: true;
      integration: HrisIntegrationItem;
      syncRun: HrisSyncRunItem;
      message: string;
    }
  | HrisAuthFailure
  | {
      ok: false;
      code:
        | 'FORBIDDEN_READ_ONLY'
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'SERVICE_UNAVAILABLE';
      message: string;
    };
