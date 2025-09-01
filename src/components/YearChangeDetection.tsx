import React from 'react';
import { useYearChangeDetection } from '@/hooks/useYearChangeDetection';
import { YearResetPopup } from '@/components/modals/YearResetPopup';
import { useAuth } from '@/hooks/useAuth';

export function YearChangeDetection() {
  const { profile } = useAuth();
  
  const {
    showResetPopup,
    isResetting,
    lastUsedYear,
    currentYear,
    handleResetConfirm,
    handleResetCancel
  } = useYearChangeDetection({
    onResetConfirmed: () => {
      // Optionally refresh the page or invalidate queries
      window.location.reload();
    }
  });

  // Only show for admin users
  if (!profile || profile.role !== 'admin') {
    return null;
  }

  return (
    <YearResetPopup
      open={showResetPopup}
      onConfirm={handleResetConfirm}
      onCancel={handleResetCancel}
      isResetting={isResetting}
      lastUsedYear={lastUsedYear}
      currentYear={currentYear}
    />
  );
} 