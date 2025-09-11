'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdminDashboard from './dashboard/dashboard';
import EventManagement from './events/event';
import QRScanner from './scanner/scanner';
import AttendanceTable from './attendence/attendance';
interface AdminUser {
  id: string;
  name: string;
  email: string;
}

export default function AdminPage() {
  const [currentView, setCurrentView] = useState('admin-dashboard');
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user is authenticated
    const checkAuth = () => {
      const user = localStorage.getItem('adminUser');
      if (user) {
        setAdminUser(JSON.parse(user));
      } else {
        // Redirect to login if not authenticated
        router.push('/admin/login');
        return;
      }
      setIsLoading(false);
    };

    checkAuth();
  }, [router]);

  const handleNavigate = (view: string) => {
    setCurrentView(view);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminUser');
    localStorage.removeItem('isAdmin');
    router.push('/admin/login');
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'admin-dashboard':
        return (
          <AdminDashboard
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            adminUser={adminUser}
          />
        );
      case 'event-management':
        return (
          <EventManagement
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            adminUser={adminUser}
          />
        );
      case 'qr-scanner':
        return (
          <QRScanner
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            adminUser={adminUser}
          />
        );
      case 'attendance-table':
        return (
          <AttendanceTable
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            adminUser={adminUser}
          />
        );
      default:
        return (
          <AdminDashboard
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            adminUser={adminUser}
          />
        );
    }
  };

  if (isLoading) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4'></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return renderCurrentView();
}
