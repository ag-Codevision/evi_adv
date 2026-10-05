'use client';

import React, { useEffect } from 'react';
import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import { GA_TRACKING_ID, pageview } from '@/lib/gtag';

export default function GoogleAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // 1. Rastreamento a cada mudança de rota (App Router)
  useEffect(() => {
    // Não rastreia telas do admin para não inflar as métricas
    if (pathname && !pathname.startsWith('/admin')) {
      const url = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');
      pageview(url);
    }
  }, [pathname, searchParams]);

  // 2. Sincronização inteligente com LGPD (Google Consent Mode v2)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncConsent = () => {
      try {
        const stored = localStorage.getItem('evi_lgpd_consent_v1');
        if (stored && typeof window.gtag === 'function') {
          const parsed = JSON.parse(stored);
          window.gtag('consent', 'update', {
            analytics_storage: parsed.analytics ? 'granted' : 'denied',
            ad_storage: parsed.marketing ? 'granted' : 'denied',
            ad_user_data: parsed.marketing ? 'granted' : 'denied',
            ad_personalization: parsed.marketing ? 'granted' : 'denied',
          });
        }
      } catch {}
    };

    // Executa ao montar
    syncConsent();

    // Ouve atualizações de consentimento em tempo real disparadas pelo banner
    window.addEventListener('evi-lgpd-consent-updated', syncConsent);
    return () => window.removeEventListener('evi-lgpd-consent-updated', syncConsent);
  }, []);

  // Se o ID do GA4 ainda não estiver no .env, a telemetria interna já está cuidando das métricas
  if (!GA_TRACKING_ID) {
    return null;
  }

  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`}
      />
      <Script
        id="google-analytics-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            
            // Google Consent Mode v2 Padrão: Negado até confirmação de cookies
            gtag('consent', 'default', {
              'analytics_storage': 'denied',
              'ad_storage': 'denied',
              'ad_user_data': 'denied',
              'ad_personalization': 'denied'
            });

            gtag('js', new Date());
            gtag('config', '${GA_TRACKING_ID}', {
              page_path: window.location.pathname,
              send_page_view: true
            });
          `,
        }}
      />
    </>
  );
}
