import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import LandingPage from "./page/LandingPage/LandingPage";
import ResumeAnalyzer1 from "./page/ResumeAnalyzer/ResumeAnalyzer1";
import Signup from "./page/Signup/Signup";
import SingIn from "./page/SignIn/SignIn";
import Dashboard from "./page/Dashboard/Dashboard";
import { useAuthStore } from "./store/useAuthStore";
import AdminDashboard from "./page/admin/AdminDashboard";
import ResultsPage from "./page/Results/ResumeAnalyzerResults"
import MyAnalysisPage from "./page/MyAnalysis/MyAnalysisPage";
import ResumeList from "./page/Resumes/ResumeList";
import ResumeBuilder from "./page/Resumes/ResumeBuilder";
import SettingsPage from "./page/Settings/SettingsPage";
import api from "./api/axiosInstance";

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

/** Hides pages in the browser. The API does its own checks on every request. */
const Protected = ({ admin = false }: { admin?: boolean }) => {
    const { isAuthenticated, user } = useAuthStore();
    const { pathname } = useLocation();
    if (!isAuthenticated) return <Navigate to="/signin" state={{ from: pathname }} replace />;
    if (admin && !user?.is_superuser) return <Navigate to="/dashboard" replace />;
    return <Outlet />;
};

export function App() {
    const { isAuthenticated, updateUser } = useAuthStore();

    // Pick up a new name or admin rights without signing in again.
    useEffect(() => {
        if (!isAuthenticated) return;
        api.get("/api/auth/me")
            .then(({ data }) => updateUser({ name: data.full_name, is_superuser: data.is_superuser }))
            .catch(() => {});
    }, [isAuthenticated, updateUser]);

    return (
        <>
            <ToastContainer position="top-right" autoClose={3000} closeOnClick pauseOnHover draggable theme="light" />
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/analyze_my_resume" element={<ResumeAnalyzer1 />} />
                    <Route path="/results/:jobId" element={<ResultsPage />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/signin" element={<SingIn />} />

                    <Route element={<Protected />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/my-analysis" element={<MyAnalysisPage />} />
                        <Route path="/resumes" element={<ResumeList />} />
                        <Route path="/resumes/:resumeId" element={<ResumeBuilder />} />
                        <Route path="/settings" element={<SettingsPage />} />
                    </Route>
                    <Route element={<Protected admin />}>
                        <Route path="/admin" element={<AdminDashboard />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </>
    );
}

export default App;
