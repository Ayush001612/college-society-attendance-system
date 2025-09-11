'use client'
import EventManagement from '@/app/admin/events/event';

export default function Page() {
  return (
    <EventManagement
      onNavigate={() => {}}
      onLogout={() => {}}
      adminUser={null}
    />
  );
}
