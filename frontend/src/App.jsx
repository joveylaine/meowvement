import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';
import Terms from './pages/Terms';
import Dashboard from './pages/Dashboard';
import ActivityLogs from './pages/ActivityLogs';
import ManageCats from './pages/ManageCats';
import BrowseCats from './pages/BrowseCats';
import CatDetails from './pages/CatDetails';
import ReportStray from './pages/ReportStray';
import MyReports from './pages/MyReports';
import ManageStrayReports from './pages/ManageStrayReports';
import AdoptCat from './pages/AdoptCat';
import MyRequests from './pages/MyRequests';
import ManageRequests from './pages/ManageRequests';
import Reports from './pages/Reports';
import ManageUsers from './pages/ManageUsers';
import Profile from './pages/Profile';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyOtp from './pages/VerifyOtp';


function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/" replace />;
}

function AdminRoute({ children }) {
  const { user } = useAuth();
  return user?.role === 'admin' ? children : <h2>Access denied</h2>;
}

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/" element={<Landing />} />
      <Route path="/about" element={<About />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/terms" element={<Terms />} />

      {/* Protected pages (require login) */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />

        {/* client pages */}
        <Route path="/cats" element={<BrowseCats />} />
        <Route path="/cats/:id" element={<CatDetails />} />
        <Route path="/cats/:id/adopt" element={<AdoptCat />} />
        <Route path="/my-requests" element={<MyRequests />} />
        <Route path="/report-stray" element={<ReportStray />} />
        <Route path="/my-reports" element={<MyReports />} />
        <Route path="/profile" element={<Profile />} />

        {/* admin pages */}
        <Route path="/admin/stray-reports" element={<AdminRoute><ManageStrayReports /></AdminRoute>} />
        <Route path="/admin/cats" element={<AdminRoute><ManageCats /></AdminRoute>} />
        <Route path="/admin/requests" element={<AdminRoute><ManageRequests /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><ManageUsers /></AdminRoute>} />
        <Route path="/admin/reports" element={<AdminRoute><Reports /></AdminRoute>} />
        <Route path="/admin/logs" element={<AdminRoute><ActivityLogs /></AdminRoute>} />
      </Route>

      {/* Fallback for unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}