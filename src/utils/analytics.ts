// Analytics tracking utility for SoftFacture
// Using Google Analytics 4 (GA4) + Database tracking

import { supabase } from '@/integrations/supabase/client';

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
  }
}

// Google Analytics 4 Measurement ID
const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX'; // Replace with your actual GA4 ID

// Initialize Google Analytics
export const initAnalytics = () => {
  // Load Google Analytics script
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  // Initialize gtag
  (window as any).dataLayer = (window as any).dataLayer || [];
  window.gtag = function() {
    (window as any).dataLayer.push(arguments);
  };

  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_title: document.title,
    page_location: window.location.href,
  });
};

// Track page views
export const trackPageView = async (page: string, title?: string) => {
  // Google Analytics tracking
  if (typeof window.gtag !== 'undefined') {
    window.gtag('config', GA_MEASUREMENT_ID, {
      page_title: title || page,
      page_location: `${window.location.origin}${page}`,
    });
  }

  // Database tracking - ACTIVÉ
  try {
    console.log('📊 Tracking page view in database:', page, title);
    
    // Appeler la fonction Supabase pour enregistrer la visite
    const { data, error } = await supabase.rpc('insert_analytics_event', {
      p_event_type: 'page_view',
      p_event_name: 'page_view',
      p_page_url: page,
      p_page_title: title || page,
      p_event_data: {
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        referrer: document.referrer || null
      }
    });

    if (error) {
      console.error('❌ Erreur lors de l\'enregistrement de la visite:', error);
    } else {
      console.log('✅ Visite enregistrée avec succès:', data);
    }
  } catch (error) {
    console.error('❌ Erreur tracking page view:', error);
  }
};

// Track custom events
export const trackEvent = async (eventName: string, parameters?: Record<string, any>) => {
  // Google Analytics tracking
  if (typeof window.gtag !== 'undefined') {
    window.gtag('event', eventName, parameters);
  }

  // Database tracking - ACTIVÉ
  try {
    console.log('📊 Tracking event in database:', eventName, parameters);
    
    // Appeler la fonction Supabase pour enregistrer l'événement
    const { data, error } = await supabase.rpc('insert_analytics_event', {
      p_event_type: 'custom_event',
      p_event_name: eventName,
      p_page_url: window.location.pathname,
      p_page_title: document.title,
      p_event_data: {
        ...parameters,
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        referrer: document.referrer || null
      }
    });

    if (error) {
      console.error('❌ Erreur lors de l\'enregistrement de l\'événement:', error);
    } else {
      console.log('✅ Événement enregistré avec succès:', data);
    }
  } catch (error) {
    console.error('❌ Erreur tracking event:', error);
  }
};

// Track trial signups
export const trackTrialSignup = async (email: string, organizationName: string) => {
  // Google Analytics tracking
  if (typeof window.gtag !== 'undefined') {
    window.gtag('event', 'trial_signup', {
      email: email,
      organization_name: organizationName,
    });
  }

  // Database tracking - ACTIVÉ avec le bon event_type
  try {
    console.log('📊 Tracking trial signup in database:', email, organizationName);
    
    // Appeler la fonction Supabase pour enregistrer l'inscription d'essai
    const { data, error } = await supabase.rpc('insert_analytics_event', {
      p_event_type: 'trial_signup', // ✅ Bon event_type pour la fonction SQL
      p_event_name: 'trial_signup',
      p_page_url: window.location.pathname,
      p_page_title: document.title,
      p_event_data: {
        email: email,
        organization_name: organizationName,
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        referrer: document.referrer || null
      }
    });

    if (error) {
      console.error('❌ Erreur lors de l\'enregistrement de l\'inscription d\'essai:', error);
    } else {
      console.log('✅ Inscription d\'essai enregistrée avec succès:', data);
    }
  } catch (error) {
    console.error('❌ Erreur tracking trial signup:', error);
  }
};

// Track paid signups
export const trackPaidSignup = async (email: string, plan: string, amount: number) => {
  // Google Analytics tracking
  if (typeof window.gtag !== 'undefined') {
    window.gtag('event', 'paid_signup', {
      email: email,
      plan: plan,
      amount: amount,
      currency: 'TND',
    });
  }

  // Database tracking - ACTIVÉ avec le bon event_type
  try {
    console.log('📊 Tracking paid signup in database:', email, plan, amount);
    
    // Appeler la fonction Supabase pour enregistrer l'inscription payante
    const { data, error } = await supabase.rpc('insert_analytics_event', {
      p_event_type: 'paid_signup', // ✅ Bon event_type pour la fonction SQL
      p_event_name: 'paid_signup',
      p_page_url: window.location.pathname,
      p_page_title: document.title,
      p_event_data: {
        email: email,
        plan: plan,
        amount: amount,
        currency: 'TND',
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        referrer: document.referrer || null
      }
    });

    if (error) {
      console.error('❌ Erreur lors de l\'enregistrement de l\'inscription payante:', error);
    } else {
      console.log('✅ Inscription payante enregistrée avec succès:', data);
    }
  } catch (error) {
    console.error('❌ Erreur tracking paid signup:', error);
  }
};



// Track trial conversions
export const trackTrialConversion = (email: string, plan: string, daysInTrial: number) => {
  trackEvent('trial_conversion', {
    email: email,
    plan: plan,
    days_in_trial: daysInTrial,
    timestamp: new Date().toISOString(),
  });
};

// Track trial expirations
export const trackTrialExpiration = (email: string, daysInTrial: number) => {
  trackEvent('trial_expiration', {
    email: email,
    days_in_trial: daysInTrial,
    timestamp: new Date().toISOString(),
  });
}; 