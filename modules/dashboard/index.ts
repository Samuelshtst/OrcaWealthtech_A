// Client-safe barrel exports untuk modul Dashboard (PB-10, PB-11, PB-12, PB-22, & PB-23).
// Layanan server-only berada di ./server/* dan diimpor langsung dari Server Component / Server Actions.

// PB-10: Dashboard Karyawan
export * from './types/employee-dashboard';
export * from './constants/employee-dashboard';
export * from './schemas/employee-dashboard-schema';
export * from './components/dashboard-banner';
export * from './components/dashboard-shortcuts';
export * from './components/dashboard-status-screen';
export * from './components/contribution-summary-card';
export * from './components/membership-status-card';
export * from './components/employee-dashboard-shell';
export * from './views/employee-dashboard-view';
export * from './views/employee-dashboard-loading';

// PB-11: Dashboard Perusahaan
export * from './types/company-dashboard';
export * from './constants/company-dashboard';
export * from './schemas/company-dashboard-schema';
export * from './components/company-dashboard-shell';
export * from './components/company-program-status-card';
export * from './components/company-metrics-grid';
export * from './components/company-division-card';
export * from './components/company-dashboard-status-screen';
export * from './views/company-dashboard-view';
export * from './views/company-dashboard-loading';

// PB-12: Pengelolaan Organisasi dan Admin Perusahaan
export * from './types/organization-management';
export * from './constants/organization-management';
export * from './schemas/organization-management-schema';
export * from './components/organization-profile-card';
export * from './components/organization-profile-edit-form';
export * from './components/organization-admin-list-card';
export * from './components/organization-invite-admin-form';
export * from './components/organization-revoke-admin-modal';
export * from './components/organization-status-screen';
export * from './views/organization-settings-view';
export * from './views/organization-invitation-accept-view';
export * from './views/organization-settings-loading';

// PB-22: Orca Sonar — Edukasi dan Pengingat Perilaku
export * from './types/orca-sonar';
export * from './constants/orca-sonar';
export * from './schemas/orca-sonar-schema';
export * from './utils/orca-sonar-rules';
export * from './components/orca-sonar-shell';
export * from './components/orca-sonar-preference-card';
export * from './components/orca-sonar-content-list';
export * from './components/orca-sonar-content-detail';
export * from './components/orca-sonar-status-screen';
export * from './components/orca-sonar-dashboard-card';
export * from './views/orca-sonar-view';
export * from './views/orca-sonar-loading';

// PB-23: Orca Pod — Dashboard Agregat Kesejahteraan Finansial
export * from './types/orca-pod';
export * from './constants/orca-pod';
export * from './schemas/orca-pod-schema';
export * from './utils/orca-pod-aggregator';
export * from './components/orca-pod-filter-bar';
export * from './components/orca-pod-kpi-grid';
export * from './components/orca-pod-cohort-chart';
export * from './components/orca-pod-goals-distribution-card';
export * from './components/orca-pod-status-screen';
export * from './views/orca-pod-view';
export * from './views/orca-pod-loading';
