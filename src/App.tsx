import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { RoleSwitcherDock } from './components/RoleSwitcherDock';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AcademicsPage } from './pages/AcademicsPage';
import { StudentsPage } from './pages/StudentsPage';
import { FeesPage } from './pages/FeesPage';
import { NoticesPage } from './pages/NoticesPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { BranchMatrixPage } from './pages/BranchMatrixPage';
import { SettingsPage } from './pages/SettingsPage';
import { BusPage } from './pages/BusPage';

const WorkspaceLayout: React.FC = () => {
  const { isAuthenticated, currentUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen w-full bg-[#F5F6F4] text-[#111915] flex relative selection:bg-[#163829] selection:text-white">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onToggleMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 w-full max-w-[1320px] mx-auto p-4 sm:p-6 lg:p-8 pb-20">
          <Routes>
            <Route path="/" element={currentUser.role === 'bus_staff' ? <BusPage /> : <DashboardPage />} />
            <Route path="/bus" element={<BusPage />} />
            <Route path="/academics" element={<AcademicsPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/faculty" element={<BranchMatrixPage />} />
            <Route path="/fees" element={<FeesPage />} />
            <Route path="/notices" element={<NoticesPage />} />
            <Route path="/complaints" element={<ComplaintsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <RoleSwitcherDock />
    </div>
  );
};

const AppRoutes: React.FC = () => {
  const { motionEnabled } = useAuth();

  return (
    <MotionConfig reducedMotion={motionEnabled ? 'user' : 'always'}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<WorkspaceLayout />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
};

export default App;
