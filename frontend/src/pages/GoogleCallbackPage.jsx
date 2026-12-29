import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/UiPrimitives';

export function GoogleCallbackPage() {
  const [params] = useSearchParams();
  const { loginWithToken } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const token = params.get('token');
    const onboarded = params.get('onboarded') === 'true';
    const err = params.get('error');
    const businessName = params.get('businessName');
    const businessCount = Number(params.get('businessCount') || '1');

    if (err || !token) {
      navigate(`/login?error=${encodeURIComponent(err || 'Google sign-in did not complete.')}`, { replace: true });
      return;
    }

    loginWithToken(token)
      .then(() => {
        const msg = businessName
          ? businessCount > 1
            ? `Fetched ${businessCount} Google Business Profiles (primary: ${businessName})!`
            : `Google Business Profile verified: ${businessName}`
          : 'Signed in with Google Business Profile!';
        toast.success(msg);
        navigate(onboarded ? '/dashboard' : '/onboarding', { replace: true });
      })
      .catch(() => {
        navigate('/login?error=' + encodeURIComponent('Could not load your Google Business Profile workspace.'), {
          replace: true,
        });
      });
  }, []);

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <LoadingSpinner label="Connecting your Google Business Profile..." />
    </div>
  );
}
