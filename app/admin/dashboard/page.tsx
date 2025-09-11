'use client'
import AdminDashboard from '@/app/admin/dashboard/dashboard';

export default function Page() {
  return (
    <AdminDashboard
      onNavigate={() => {}}
      onLogout={() => {}}
      adminUser={null}
    />
  );
}
