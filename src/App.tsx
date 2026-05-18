import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import ProjectDetails from "./pages/ProjectDetails";
import ClientPortal from "./pages/ClientPortal";

function ProtectedRoute({ children, role }: { children: React.ReactNode, role?: "admin" | "client" }) {
  const { appUser, loading } = useAuth();

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="w-12 h-12 border-4 border-brand-navy border-t-transparent rounded-full animate-spin" /></div>;
  if (!appUser) return <Navigate to="/login" />;
  if (role && appUser.role !== role) return <Navigate to="/" />;

  return <>{children}</>;
}

function HomeRedirect() {
  const { appUser } = useAuth();
  if (appUser?.role === "admin") return <Navigate to="/admin/projects" />;
  return <ClientPortal />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <HomeRedirect />
            </ProtectedRoute>
          } />

          {/* Admin Routes */}
          <Route path="/admin/projects" element={
            <ProtectedRoute role="admin">
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/project/:id" element={
            <ProtectedRoute role="admin">
              <ProjectDetails />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
