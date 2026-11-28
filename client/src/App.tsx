import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './layouts/AppLayout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Opportunities } from './pages/Opportunities';
import { CareerExplorer } from './pages/CareerExplorer';
import { Roadmaps } from './pages/Roadmaps';
import { RoadmapDetail } from './pages/RoadmapDetail';
import { ResumeBuilder } from './pages/ResumeBuilder';
import { AIAssistant } from './pages/AIAssistant';
import { SavedOpportunities } from './pages/SavedOpportunities';
import { Notifications } from './pages/Notifications';
import { Profile } from './pages/Profile';
import { SystemStatus } from './pages/SystemStatus';
import { SourceMonitor } from './pages/SourceMonitor';
import { AdminDashboard } from './pages/AdminDashboard';
import { OpportunityDetail } from './pages/OpportunityDetail';
import {
  ScholarshipsPage,
  InternshipsPage,
  HackathonsPage,
  FellowshipsResearchPage,
  TrainingCertificationsPage,
  CompetitionsEventsPage,
  GovernmentJobsPage,
  PrivateJobsPage,
} from './pages/CategoryPages';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { student, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-xs font-semibold text-slate-400">Authenticating RGUKT Session...</div>
        </div>
      </div>
    );
  }

  if (!student) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Root Redirect helper
const RootRedirect: React.FC = () => {
  const { student, isLoading } = useAuth();
  if (isLoading) return null;
  return student ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Application Routes */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/scholarships" element={<ScholarshipsPage />} />
            <Route path="/internships" element={<InternshipsPage />} />
            <Route path="/hackathons" element={<HackathonsPage />} />
            <Route path="/fellowships-research" element={<FellowshipsResearchPage />} />
            <Route path="/training-certifications" element={<TrainingCertificationsPage />} />
            <Route path="/competitions-events" element={<CompetitionsEventsPage />} />
            <Route path="/government-jobs" element={<GovernmentJobsPage />} />
            <Route path="/private-jobs" element={<PrivateJobsPage />} />
            <Route path="/opportunities" element={<Opportunities />} />
            <Route path="/opportunities/:id" element={<OpportunityDetail />} />
            <Route path="/career-explorer" element={<CareerExplorer />} />
            <Route path="/roadmaps" element={<Roadmaps />} />
            <Route path="/roadmaps/:id" element={<RoadmapDetail />} />
            <Route path="/resume-builder" element={<ResumeBuilder />} />
            <Route path="/ai-assistant" element={<AIAssistant />} />
            <Route path="/saved" element={<SavedOpportunities />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/system-status" element={<SystemStatus />} />
            <Route path="/source-monitor" element={<SourceMonitor />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          {/* Fallback Catch-all */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;

