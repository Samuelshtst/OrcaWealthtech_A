// Client-safe barrel exports untuk modul Dashboard (PB-10, PB-11, & PB-12).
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
