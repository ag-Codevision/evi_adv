/**
 * Google Analytics 4 (GA4) & Biblioteca de Telemetria do EVI Advogados
 */

export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_ID || '';

// Declaração de tipos para window.gtag e window.dataLayer
declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

/**
 * Registra visualização de página no Google Analytics e na telemetria interna
 */
export const pageview = (url: string) => {
  if (typeof window === 'undefined') return;

  // 1. Google Analytics (se o ID estiver configurado)
  if (GA_TRACKING_ID && typeof window.gtag === 'function') {
    window.gtag('config', GA_TRACKING_ID, {
      page_path: url,
    });
  }

  // 2. Telemetria interna para alimentar o painel admin em tempo real
  sendInternalTelemetry({
    event_type: 'pageview',
    page_path: url,
    referrer: document.referrer || '',
    device_type: getDeviceType(),
  });
};

/**
 * Envia evento personalizado para o GA4 e painel administrativo
 */
export const trackEvent = (action: string, params: Record<string, any> = {}) => {
  if (typeof window === 'undefined') return;

  // 1. Envio para o Google Analytics
  if (GA_TRACKING_ID && typeof window.gtag === 'function') {
    window.gtag('event', action, params);
  }

  // 2. Envio para a telemetria interna
  sendInternalTelemetry({
    event_type: action.startsWith('conversion_') ? 'conversion' : 'event',
    event_name: action,
    page_path: window.location.pathname,
    referrer: document.referrer || '',
    device_type: getDeviceType(),
    metadata: params,
  });
};

/**
 * Atalho: Rastreamento de cliques no WhatsApp (Conversão de Lead)
 */
export const trackWhatsAppClick = (source: string, extra: Record<string, any> = {}) => {
  trackEvent('conversion_whatsapp_click', {
    source,
    event_category: 'Conversão',
    event_label: `WhatsApp - ${source}`,
    value: 1,
    ...extra,
  });
};

/**
 * Atalho: Rastreamento de envio de formulário de contato
 */
export const trackContactFormSubmit = (details: Record<string, any> = {}) => {
  trackEvent('conversion_contact_form_submit', {
    event_category: 'Conversão',
    event_label: 'Formulário de Contato Enviado',
    value: 1,
    ...details,
  });
};

/**
 * Atalho: Rastreamento de chamadas telefônicas (tel:)
 */
export const trackPhoneClick = (phoneNumber: string) => {
  trackEvent('click_phone_number', {
    event_category: 'Contato',
    event_label: phoneNumber,
  });
};

/**
 * Atalho: Rastreamento de e-mails diretos (mailto:)
 */
export const trackEmailClick = (email: string) => {
  trackEvent('click_email_link', {
    event_category: 'Contato',
    event_label: email,
  });
};

/**
 * Atalho: Rastreamento de interesse em Área de Atuação específica
 */
export const trackServiceClick = (serviceName: string) => {
  trackEvent('view_legal_practice_area', {
    event_category: 'Engajamento',
    service_name: serviceName,
  });
};

/**
 * Detecta dispositivo básico do visitante
 */
function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return 'tablet';
  }
  if (/Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

/**
 * Envia o evento de forma não-bloqueante para o endpoint de telemetria interno
 */
function sendInternalTelemetry(payload: Record<string, any>) {
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/track', blob);
    } else {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Falha silenciosa para não impactar a navegação do usuário
  }
}
