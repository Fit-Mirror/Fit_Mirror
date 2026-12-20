import { useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { SettingsProvider } from '@/lib/SettingsContext';
import { WalletProvider } from '@/lib/WalletContext';
import AppLayout from '@/components/navigation/AppLayout';
import Feed from '@/pages/Feed';
import Home from '@/pages/Home';
import Plan from '@/pages/Plan';
import Activity from '@/pages/Activity';
import WorkoutDetail from '@/pages/WorkoutDetail';
import TryWorkout from '@/pages/TryWorkout';
import PushUpPractice from '@/pages/PushUpPractice';
import AttemptResult from '@/pages/AttemptResult';
import Profile from '@/pages/Profile';
import CreateWorkout from '@/pages/CreateWorkout';
import Pro from '@/pages/Pro';
import Challenge from '@/pages/Challenge';
import Achievements from '@/pages/Achievements';
import Settings from '@/pages/Settings';
import Login from '@/pages/Login';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const signIn = <Navigate to="/login" replace state={{ returnTo: location.pathname + location.search }} />;

  // Preload pose models in the background so both attempt modes start faster.
  useEffect(() => {
    if (isLoadingAuth) return;
    import('@/lib/mediapipePose').then(m => m.warmMediaPipePose()).catch(() => {});
    import('@/lib/poseDetection').then(m => m.loadPoseDetector()).catch(() => {});
  }, [isLoadingAuth]);

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div role="status" aria-label="Loading Fit Mirror" className="size-8 animate-spin rounded-full border-4 border-accent/20 border-t-accent" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to={location.state?.returnTo || '/'} replace /> : <Login />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/exercise" element={<Feed />} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/activity" element={<Activity />} />
        <Route path="/workout/:id" element={<WorkoutDetail />} />
        <Route path="/try/push-up-practice" element={isAuthenticated ? <PushUpPractice key={user?.id} userId={user?.id} /> : signIn} />
        <Route path="/try/:id" element={isAuthenticated ? <TryWorkout /> : signIn} />
        <Route path="/result/:id" element={isAuthenticated ? <AttemptResult /> : signIn} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/create" element={isAuthenticated ? <CreateWorkout /> : signIn} />
        <Route path="/pro" element={<Pro />} />
        <Route path="/challenge" element={isAuthenticated ? <Challenge /> : signIn} />
        <Route path="/store" element={<Navigate to="/" replace />} />
        <Route path="/achievements" element={isAuthenticated ? <Achievements /> : signIn} />
        <Route path="/settings" element={isAuthenticated ? <Settings /> : signIn} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <WalletProvider>
          <QueryClientProvider client={queryClientInstance}>
            <Router>
              <AuthenticatedApp />
            </Router>
            <Toaster />
          </QueryClientProvider>
        </WalletProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;
