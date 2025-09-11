'use client'
import QRScanner from '@/app/admin/scanner/scanner';

export default function Page() {
  return (
    <QRScanner
      onNavigate={() => {}}
      onLogout={() => {}}
      adminUser={null}
    />
  );
}
