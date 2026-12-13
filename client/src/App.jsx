import { Routes, Route, Link } from 'react-router-dom';
import PublicLayout from './components/PublicLayout.jsx';
import Landing from './pages/Landing.jsx';
import Register from './pages/Register.jsx';
import StudentLogin from './pages/StudentLogin.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Overview from './pages/admin/Overview.jsx';
import Students from './pages/admin/Students.jsx';
import Classes from './pages/admin/Classes.jsx';
import StudentDetail from './pages/admin/StudentDetail.jsx';
import RequireRole from './components/RequireRole.jsx';

function NotFound() {
  return (
    <div className="center-fill">
      <div style={{ textAlign: 'center' }}>
        <h1>Page not found</h1>
        <p className="muted">The page you are looking for does not exist.</p>
        <Link to="/" className="btn btn-primary">Back to home</Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<StudentLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/student" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
      </Route>

      <Route path="/admin" element={<RequireRole role="admin"><AdminLayout /></RequireRole>}>
        <Route index element={<Overview />} />
        <Route path="students" element={<Students />} />
        <Route path="students/:id" element={<StudentDetail />} />
        <Route path="classes" element={<Classes />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
