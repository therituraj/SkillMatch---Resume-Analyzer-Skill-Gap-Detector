import { BrowserRouter, Routes, Route, Navigate} from "react-router-dom";
import LandingPage from "./page/LandingPage/LandingPage";
import ResumeAnalyzer1 from "./page/ResumeAnalyzer/ResumeAnalyzer1";
import Signup from "./page/Signup/Signup";
import SingIn from "./page/SignIn/SignIn";
import Dashboard from "./page/Dashboard/Dashboard";
import { useAuthStore } from "./store/useAuthStore";
import AdminDashboard from "./page/admin/AdminDashboard";
import ResultsPage from "./page/Results/ResumeAnalyzerResults"
import MyAnalysisPage from "./page/MyAnalysis/MyAnalysisPage";

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export function App() {
const { isAuthenticated } = useAuthStore();
return (
    <>
    <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />
        <BrowserRouter>
            <Routes>
                <Route path="/" index element={<LandingPage />} />
                {/* <Route path="/analyze_my_resume" element={<ResumeAnalyzer />} /> */}
                <Route path="/analyze_my_resume" element={<ResumeAnalyzer1/>} />
                <Route path="/results/:jobId" element={<ResultsPage/>} />

                <Route path="/signup" element={<Signup />} />
                <Route path="/signin" element={<SingIn />} />

                <Route path="/admin" element={<AdminDashboard />} />

            </Routes>
            {isAuthenticated && (
                <Routes>
                    <Route path="/results/:resumeId" element={<ResumeAnalyzer1 />} />
                    <Route path="/my-analysis" element={<MyAnalysisPage />} />
                    <Route path="/results/view/:resumeId" element={<ResumeAnalyzer1 />} />
                    <Route path="/dashboard" 
                        element={isAuthenticated ? <Dashboard /> : <Navigate to="/signin" />}
                    />

                </Routes>
            )}
        </BrowserRouter>
    </>
)
}

export default App;