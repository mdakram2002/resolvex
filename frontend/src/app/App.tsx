import { useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthContext } from "../auth/AuthContext";
import { getStoredUser } from "../api";
import { GuestWriteGuard, ProtectedLayout } from "../layouts/ProtectedLayout";
import AssistantPage from "../pages/AssistantPage";
import AuditPage from "../pages/AuditPage";
import AdminPage from "../pages/AdminPage";
import CreateRequestPage from "../pages/CreateRequestPage";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import QueuePage from "../pages/QueuePage";
import RequestDetailPage from "../pages/RequestDetailPage";
import RequestsPage from "../pages/RequestsPage";
import SettingsPage from "../pages/SettingsPage";
import WorkflowsPage from "../pages/WorkflowsPage";
import type { User } from "../api";

export default function App() {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const authValue = useMemo(() => ({ user, setUser }), [user]);

  return (
    <AuthContext.Provider value={authValue}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route path="/signup" element={user ? <Navigate to="/" replace /> : <LoginPage initialRegister />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<HomePage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="requests/new" element={<GuestWriteGuard><CreateRequestPage /></GuestWriteGuard>} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="requests/:ticketId" element={<RequestDetailPage />} />
          <Route path="agent" element={<QueuePage />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="workflows" element={<WorkflowsPage />} />
          <Route path="audit" element={<AuditPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthContext.Provider>
  );
}
