import { BrowserRouter, Routes, Route, Navigate} from "react-router-dom";
import LandingPage from "./page/LandingPage/LandingPage";
import ResumeAnalyzer from "./page/ResumeAnalyzer/ResumeAnalyzer";
import Signup from "./page/Signup/Signup";
import SingIn from "./page/SignIn/SignIn";
import Dashboard from "./page/Dashboard/Dashboard";
import { useAuthStore } from "./store/useAuthStore";

export function App() {
const { isAuthenticated } = useAuthStore();
return (
    <>
        <BrowserRouter>
            <Routes>
                <Route path="/" index element={<LandingPage />} />
                <Route path="/analyze_my_resume" element={<ResumeAnalyzer />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/signin" element={<SingIn />} />

            </Routes>
            {isAuthenticated && (
                <Routes>
                    <Route path="/results/:resumeId" element={<ResumeAnalyzer />} />
                    <Route path="/results/view/:resumeId" element={<ResumeAnalyzer />} />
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