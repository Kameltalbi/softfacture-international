import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useTrialStatus } from '@/hooks/useTrialStatus';

export const TrialWarningBanner = () => {
  const { shouldShowWarning, warningMessage, loading } = useTrialStatus();
  const navigate = useNavigate();

  if (loading || !shouldShowWarning) {
    return null;
  }

  const handleUpgrade = () => {
    navigate('/pricing');
  };

  const handleClose = () => {
    // Optionally store in localStorage to hide for this session
    localStorage.setItem('trial-warning-dismissed', 'true');
  };

  // Check if user dismissed the warning
  const isDismissed = localStorage.getItem('trial-warning-dismissed') === 'true';

  if (isDismissed) {
    return null;
  }

  return (
    <div className="bg-amber-50 border-b border-amber-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <p className="text-sm font-medium text-amber-800">
              {warningMessage}
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button
              onClick={handleUpgrade}
              size="sm"
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              Mettre à niveau
            </Button>
            <button
              onClick={handleClose}
              className="text-amber-600 hover:text-amber-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}; 