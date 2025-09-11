'use client';
import { Button } from '@/app/components/ui/button';
import {
  Users,
  BarChart3,
  QrCode,
  Calendar,
  FileText,
  LogOut,
  Menu,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/app/components/ui/sheet';


interface AdminLayoutProps {
  children: React.ReactNode;
  currentView: string;
  onLogout: () => void;
  onNavigate: (view: string) => void;
  adminUser: { id: string; name: string; email: string } | null;
}

export default function AdminLayout({
  children,
  currentView,
  onNavigate,
  onLogout,
  adminUser,
}: AdminLayoutProps) {
  const menuItems = [
    { id: 'admin-dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'attendance-table', label: 'Students', icon: Users },
    { id: 'qr-scanner', label: 'QR Scanner', icon: QrCode },
    { id: 'event-management', label: 'Events', icon: Calendar },
    { id: 'attendance-records', label: 'Records', icon: FileText },
  ];

  const SidebarContent = () => (
    <div className='flex flex-col h-full'>
      {/*Logo */}
      <div className='p-6 border-b border-border'>
        <div className='flex items-center space-x-3'>
          <div className='w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center'>
            <Users className='h-5 w-5 text-white' />
          </div>
          <div>
            <h2 className='font-semibold'>The Impeccables</h2>
            <p className='text-xs text-muted-foreground'>Admin Panel</p>
          </div>
        </div>
      </div>
      {/*Navigation*/}

      <nav className='flex-1 p-4'>
        <div className='space-y-2'>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <Button
                key={item.id}
                variant={isActive ? 'default' : 'ghost'}
                className={`w-full justify-start ${
                  isActive ? 'bg-primary text-primary-foreground' : ''
                }`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon className='h-4 w-4 mr-3' />
                {item.label}
              </Button>
            );
          })}
        </div>
      </nav>

      {/* User Info & Logout */}
      <div className='p-4 border-t border-border'>
        {adminUser && (
          <div className='mb-4 p-3 bg-muted rounded-lg'>
            <p className='font-medium text-sm'>{adminUser.name}</p>
            <p className='text-xs text-muted-foreground'>{adminUser.email}</p>
          </div>
        )}

        <Button
          variant='outline'
          className='w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-5'
          onClick={onLogout}
        >
          <LogOut className='h-4 w-4 mr-3' />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className='min-h-screen bg-background flex'>
      {/* Desktop Sidebar */}
      <aside className='hidden md:flex w-64 bg-white border-r border-border'>
        <SidebarContent />
      </aside>
      {/*Main Content */}
      <div className='flex flex-1 flex-col'>
        {/* Mobile Header */}
        <header className='md:hidden bg-white border-b border-border p-4'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center space-x-3'>
              <div className='w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center'>
                <Users className='h-5 w-5 text-white' />
              </div>
              <span className='font-semibold'>The Impeccables</span>
            </div>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant='ghost' size='sm'>
                  <Menu className='h-5 w-5' />
                </Button>
              </SheetTrigger>
              <SheetContent side='left' className='p-0 w-64'>
                <SidebarContent />
              </SheetContent>
            </Sheet>
          </div>
        </header>
        {/* Page Content */}
        <main className='flex-1 overflow-auto'>{children}</main>
      </div>
    </div>
  );
}
