import { lazy, Suspense } from "react";
import PageSkeleton from "./components/ui/PageSkeleton";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));

import ProtectedRoute from "./components/ProtectedRoute";
const AdminLayout = lazy(() => import("./layouts/AdminLayout"));

const Students = lazy(() => import("./pages/students/Students"));
const StudentForm = lazy(() => import("./pages/students/StudentForm"));
const StudentDetails = lazy(() => import("./pages/students/StudentDetails"));

const Faculty = lazy(() => import("./pages/faculty/Faculty"));
const FacultyForm = lazy(() => import("./pages/faculty/FacultyForm"));
const FacultyDetails = lazy(() => import("./pages/faculty/FacultyDetails"));

const LeaveManagement = lazy(() => import("./pages/leave/LeaveManagement"));
const Examinations = lazy(() => import("./pages/examinations/Examinations"));
const FeeManagement = lazy(() => import("./pages/fees/FeeManagement"));
const Settings = lazy(() => import("./pages/settings/Settings"));

const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const CompleteRegistration = lazy(() => import("./pages/auth/CompleteRegistration"));
const AuthCallbackPage = lazy(() => import("./pages/auth/AuthCallbackPage"));
const PendingApprovalPage = lazy(() => import("./pages/auth/PendingApprovalPage"));
const RegistrationApprovals = lazy(() => import("./pages/auth/RegistrationApprovals"));
const PortalLayout = lazy(() => import("./pages/portal/PortalLayout"));
export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageSkeleton fullScreen />}>
      <Routes>
<Route path="/register" element={<RegisterPage/>}/>
<Route path="/register/complete" element={<CompleteRegistration/>}/>
<Route path="/auth/callback" element={<AuthCallbackPage/>}/>
<Route path="/pending-approval" element={<PendingApprovalPage/>}/>
<Route path="/student/*" element={<ProtectedRoute role="student"><PortalLayout role="student"/></ProtectedRoute>}/>
<Route path="/faculty-portal/*" element={<ProtectedRoute role="teacher"><PortalLayout role="teacher"/></ProtectedRoute>}/>

        <Route
          path="/"
          element={<LandingPage />}
        />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />
        <Route
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >

          <Route path="/registrations" element={<RegistrationApprovals/>}/>
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/students"
            element={<Students />}
          />

          <Route
            path="/students/add"
            element={<StudentForm />}
          />

          <Route
            path="/students/:rollno"
            element={<StudentDetails />}
          />

          <Route
            path="/students/:rollno/edit"
            element={<StudentForm />}
          />

          <Route
            path="/faculty"
            element={<Faculty />}
          />

          <Route
            path="/faculty/add"
            element={<FacultyForm />}
          />

          <Route
            path="/faculty/:empid"
            element={<FacultyDetails />}
          />

          <Route
            path="/faculty/:empid/edit"
            element={<FacultyForm />}
          />

          <Route
            path="/student-leave"
            element={
              <LeaveManagement
                key="student"
                type="student"
              />
            }
          />

          <Route
            path="/faculty-leave"
            element={
              <LeaveManagement
                key="faculty"
                type="faculty"
              />
            }
          />

          <Route
            path="/examinations"
            element={<Examinations />}
          />

          <Route
            path="/fees"
            element={<FeeManagement />}
          />

          <Route
            path="/settings"
            element={<Settings />}
          />

        </Route>

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </Suspense>
    </BrowserRouter>
  );
}
