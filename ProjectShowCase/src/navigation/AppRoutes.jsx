import { useEffect } from "react";
import { Routes, Route, Navigate, Outlet, useNavigate, useLocation } from "react-router-dom";
import { getSession, signOut } from "../services/authService.js";
import { isAdminAuthenticated } from "../services/authServiceAdmin.js";
import { isApiMode } from "../services/dataMode.js";
import AdminApprove from "../admin/AdminApprove.jsx";
import AdminDashboard from "../admin/AdminDashboard.jsx";
import AdminLogin from "../auth/AdminLogin.jsx";
import SignIn from "../auth/SignIn.jsx";
import Home from "../general/Home.jsx";
import ProjectDetail from "../general/ProjectDetail.jsx";
import Uploads from "../general/Uploads.jsx";
import Profile from "../general/Profile.jsx";
import Notifications from "../general/Notifications.jsx";
import GoogleCallback from "../auth/GoogleCallback.jsx";

const titles = {
  "/admin/login": "Practice School Admin — Login",
  "/admin/dashboard": "Practice School Admin — Dashboard",
  "/admin/approve": "Practice School Admin — Approve",
  "/projects": "Practice School — Projects",
  "/project-detail": "Practice School — Project Detail",
  "/uploads": "Practice School — Upload Project",
  "/login": "Practice School — Sign In",
  "/signup": "Practice School — Sign In",
  "/profile": "Practice School — Profile",
  "/notifications": "Practice School — Notifications",
};

// Route guards use the active auth service; replace the service implementation
// with the backend session contract without duplicating checks in each page.
function RequireStudent({ children }) {
  const session = getSession();
  const { pathname } = useLocation();

  if (!session) {
    return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  }
  if (session.role !== "student") return <Navigate to="/projects" replace />;
  return children;
}

function LegacySignupRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: "/login", search, hash }} replace />;
}

function RequireAdmin() {
  const session = getSession();
  if (isApiMode && !session) return <Navigate to="/login?next=%2Fadmin%2Fdashboard" replace />;
  if (isApiMode && session?.role !== "administrator") return <Navigate to="/projects" replace />;
  if (!isApiMode && !isAdminAuthenticated()) return <Navigate to="/admin/login" replace />;
  return <Outlet />;
}

function Logout() {
  useEffect(() => {
    signOut();
  }, []);
  return <Navigate to="/projects" replace />;
}

export default function AppRoutes() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Page scripts call window.__go(), and internal <a href="/..."> links use the router.
  useEffect(() => {
    window.__go = (to) => navigate(to);
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target === "_blank") return;
      const href = a.getAttribute("href");
      if (href && href.startsWith("/") && !href.startsWith("//")) {
        e.preventDefault();
        navigate(href);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigate]);

  useEffect(() => {
    document.title = titles[pathname] || "Practice School";
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/auth/callback" element={<GoogleCallback />} />
      <Route element={<RequireAdmin />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/approve" element={<AdminApprove />} />
      </Route>
      <Route path="/projects" element={<Home />} />
      <Route path="/project-detail" element={<ProjectDetail />} />
      <Route path="/uploads" element={<RequireStudent><Uploads /></RequireStudent>} />
      <Route path="/login" element={<SignIn />} />
      <Route path="/signup" element={<LegacySignupRedirect />} />
      <Route path="/profile" element={<RequireStudent><Profile /></RequireStudent>} />
      <Route path="/notifications" element={<RequireStudent><Notifications /></RequireStudent>} />
      <Route path="/logout" element={<Logout />} />
      <Route path="*" element={<Navigate to="/projects" replace />} />
    </Routes>
  );
}
