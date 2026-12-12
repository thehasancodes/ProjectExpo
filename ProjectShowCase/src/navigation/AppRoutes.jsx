import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminApprove from '../admin/AdminApprove.jsx'
import AdminDashboard from '../admin/AdminDashboard.jsx'
import AdminLogin from '../auth/AdminLogin.jsx'

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/admin/login" replace />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/approve" element={<AdminApprove />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRoutes