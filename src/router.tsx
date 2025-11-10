import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Login } from './pages/Login';
import { StudentDashboard } from './pages/StudentDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { AssignmentDetails } from './pages/AssignmentDetails';
import { Calendar } from './pages/Calendar';
import Students from './pages/Students';

const Protected: React.FC<{ children: React.ReactNode; role?: 'student' | 'teacher' }>= ({ children, role }) => {
  const { token, isStudent, isTeacher } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (role === 'student' && !isStudent) return <Navigate to={isTeacher ? '/teacher' : '/'} replace />;
  if (role === 'teacher' && !isTeacher) return <Navigate to={isStudent ? '/student' : '/'} replace />;
  return <>{children}</>;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/student" element={<Protected role="student"><StudentDashboard /></Protected>} />
        <Route path="/calendar" element={<Protected role="student"><Calendar /></Protected>} />
        <Route path="/teacher" element={<Protected role="teacher"><TeacherDashboard /></Protected>} />
        <Route path="/teacher/students" element={<Protected role="teacher"><Students /></Protected>} />
        <Route path="/assignment/:id" element={<Protected role="teacher"><AssignmentDetails /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
