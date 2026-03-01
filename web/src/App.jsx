import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BigScreen } from '@/pages/BigScreen';
import { Dashboard } from '@/pages/Dashboard';
import { Devices } from '@/pages/Devices';
import { DeviceDetail } from '@/pages/DeviceDetail';
import { DeviceRegister } from '@/pages/DeviceRegister';
import { History } from '@/pages/History';
import { Alarms } from '@/pages/Alarms';
import { Settings } from '@/pages/Settings';
import { Users } from '@/pages/Users';
import { Profile } from '@/pages/Profile';
import { Login } from '@/pages/Login';
import { useAuthStore } from '@/stores/authStore';
import { Loader2 } from 'lucide-react';

// 加载状态组件
function AuthLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-slate-600">加载中...</p>
      </div>
    </div>
  );
}

// 受保护路由组件
function ProtectedRoute({
  children,
  requiredRoles,
}) {
  const { isAuthenticated, hasRole, isHydrated } = useAuthStore();

  // 等待 Zustand 从 localStorage 恢复状态
  if (!isHydrated) {
    return <AuthLoading />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoles && !hasRole(requiredRoles)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 公开路由 */}
        <Route path="/" element={<BigScreen />} />
        <Route path="/login" element={<Login />} />

        {/* 需要登录的路由 */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/devices"
          element={
            <ProtectedRoute requiredRoles={['admin', 'operator', 'viewer']}>
              <Devices />
            </ProtectedRoute>
          }
        />
        <Route
          path="/devices/register"
          element={
            <ProtectedRoute requiredRoles={['admin']}>
              <DeviceRegister />
            </ProtectedRoute>
          }
        />
        <Route
          path="/devices/:id"
          element={
            <ProtectedRoute requiredRoles={['admin', 'operator', 'viewer']}>
              <DeviceDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute requiredRoles={['admin', 'operator', 'viewer']}>
              <History />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alarms"
          element={
            <ProtectedRoute requiredRoles={['admin', 'operator']}>
              <Alarms />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute requiredRoles={['admin']}>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute requiredRoles={['admin']}>
              <Users />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
