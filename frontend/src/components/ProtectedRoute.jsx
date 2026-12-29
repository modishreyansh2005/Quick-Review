import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from './UiPrimitives';

export function ProtectedRoute({ children, allowWithoutBusiness = false }) {
  const { isAuthenticated, loading, activeBusiness } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <LoadingSpinner label="Loading your workspace..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowWithoutBusiness && (!activeBusiness || !activeBusiness.onboardingCompleted)) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}
