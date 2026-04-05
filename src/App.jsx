import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import useStore from './store/useStore';
import Navbar from './components/shared/Navbar';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/AdminDashboard';
import AnnotationPage from './pages/AnnotationPage';
import ReviewerPage from './pages/ReviewerPage';
import Loader from './components/shared/Loader';

const Layout = () => (
  <div className="min-h-screen bg-[#0A0A0F] text-white">
    <Navbar />
    <main className="max-w-[1600px] mx-auto px-8 py-8">
      <Outlet />
    </main>
  </div>
);

const RequireAuth = ({ allowedRoles }) => {
  const { user, token } = useStore();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to correct home for their role
    if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
    if (user.role === 'REVIEWER') return <Navigate to="/reviewer" replace />;
    return <Navigate to="/annotate" replace />;
  }
  return <Outlet />;
};

const RoleRedirect = () => {
  const { user, token } = useStore();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (user.role === 'REVIEWER') return <Navigate to="/reviewer" replace />;
  return <Navigate to="/annotate" replace />;
};

function App() {
  const { token, user } = useStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    const handleAuthChange = () => setReady((r) => r); // trigger re-render
    window.addEventListener('auth-change', handleAuthChange);
    return () => window.removeEventListener('auth-change', handleAuthChange);
  }, []);

  if (!ready) return <Loader />;

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        {/* Public */}
        <Route path="/login" element={
          token && user ? <RoleRedirect /> : <LoginPage />
        } />

        {/* Authenticated layout */}
        <Route element={<Layout />}>
          <Route path="/" element={<RoleRedirect />} />

          {/* Admin */}
          <Route element={<RequireAuth allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/task/:taskId/view" element={<AnnotationPage />} />
          </Route>

          {/* Annotator */}
          <Route element={<RequireAuth allowedRoles={['ANNOTATOR']} />}>
            <Route path="/annotate" element={<AnnotationPage />} />
            <Route path="/annotate/:taskId" element={<AnnotationPage />} />
          </Route>

          {/* Reviewer */}
          <Route element={<RequireAuth allowedRoles={['REVIEWER']} />}>
            <Route path="/reviewer" element={<ReviewerPage />} />
          </Route>
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
