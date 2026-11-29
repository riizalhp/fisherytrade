import React from 'react';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/layout/AdminShell';
import { getAdminSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect('/login');
  }

  return (
    <AdminShell
      adminUser={{
        email: session.email,
        name: session.name,
        picture: session.picture,
      }}
    >
      {children}
    </AdminShell>
  );
}
