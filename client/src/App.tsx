import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./page/LandingPage/LandingPage";
import ResumeAnalyzer from "./page/ResumeAnalyzer/ResumeAnalyzer";

export function App() {
return (
    <>
        <BrowserRouter>
            <Routes>
                <Route path="/" index element={<LandingPage />} />
                <Route path="/analyze_my_resume" element={<ResumeAnalyzer />} />
                <Route path="/results/:resumeId" element={<ResumeAnalyzer />} />
                <Route path="/results/view/:resumeId" element={<ResumeAnalyzer />} />
            </Routes>
        </BrowserRouter>
    </>
)
}

export default App;