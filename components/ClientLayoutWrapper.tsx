'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import LgpdConsentBanner from './LgpdConsentBanner';
import GoogleAnalytics from './GoogleAnalytics';

export default function ClientLayoutWrapper({
  topbar,
  footer,
  whatsapp,
  motion,
  children
}: {
  topbar: React.ReactNode;
  footer: React.ReactNode;
  whatsapp: React.ReactNode;
  motion: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAuthPage = pathname?.startsWith('/admin/login');

  return (
    <>
      <Suspense fallback={null}>
        <GoogleAnalytics />
      </Suspense>
      {!isAuthPage && topbar}
      {!isAuthPage && motion}
      {children}
      {!isAuthPage && footer}
      {!isAuthPage && whatsapp}
      {!isAuthPage && <LgpdConsentBanner />}
    </>
  );
}
