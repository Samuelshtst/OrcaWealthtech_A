import { PayrollWorkspaceSkeleton } from '../components/payroll-status-screen';

export function PayrollSettlementLoading() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6 lg:px-8">
      <PayrollWorkspaceSkeleton />
    </div>
  );
}
