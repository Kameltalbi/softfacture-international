import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView, trackEvent } from '@/utils/analytics';

// Hook to automatically track page views
export const usePageTracking = () => {
  const location = useLocation();

  useEffect(() => {
    // Track page view when location changes
    trackPageView(location.pathname, document.title);
  }, [location]);
};

// Hook to track user interactions
export const useAnalytics = () => {
  const trackFormSubmission = (formName: string, success: boolean, details?: Record<string, any>) => {
    trackEvent('form_submission', {
      form_name: formName,
      success,
      page: window.location.pathname,
      timestamp: new Date().toISOString(),
      ...details,
    });
  };

  return {
    trackFormSubmission,
  };
}; 