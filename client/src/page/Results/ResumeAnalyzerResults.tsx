import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle, XCircle, Award, Download, ArrowLeft } from 'lucide-react';
import api from '@/api/axiosInstance';
import Navigation  from '../LandingPage/Navigation';
import Footer  from '../LandingPage/Footer';
import DashboardLayout from '@/page/Dashboard/Dashboard_Layout';
import { useAuthStore } from '@/store/useAuthStore';


interface AnalysisResult {
  score: number;
  matchingSkills: string[];
  missingSkills: string[];
  suggestions: Array<{
    title: string;
    description: string;
  }>;
  matchingPercentage: number;
  completeness: number;
  experienceMatch: number;
}

const ResultsPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const {user,isAuthenticated} = useAuthStore();

  useEffect(() => {
    const fetchResults = async () => {
      if (!jobId) {
        setError('No job ID provided');
        setLoading(false);
        return;
      }

      try {
        // Fetch results from your API
        const response = await api.get(`/api/v1/resume-analysis/report/${jobId}`);
        console.log('Fetched analysis response:', response.data);

        setAnalysisResult(response.data.result);
        // if (response.data.status === 'completed') {
        // } else if (response.data.status === 'failed') {
        //   setError('Analysis failed. Please try again.');
        // } else {
        //   setError('Analysis is still processing. Please wait...');
        // }
      } catch (err) {
        console.error('Error fetching results:', err);
        setError('Failed to load results. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    // Add a small delay for better UX
    setTimeout(fetchResults, 1000);
  }, [jobId]);

  // const downloadReport = async () => {
  //   try {
  //     const response = await api.post('/api/download-report', { job_id: jobId }, {
  //       responseType: 'blob'
  //     });
      
  //     // Create download link
  //     const url = window.URL.createObjectURL(new Blob([response.data]));
  //     const link = document.createElement('a');
  //     link.href = url;
  //     link.setAttribute('download', `resume-analysis-${jobId}.pdf`);
  //     document.body.appendChild(link);
  //     link.click();
  //     link.remove();
  //     window.URL.revokeObjectURL(url);
  //   } catch (err) {
  //     console.error('Error downloading report:', err);
  //     alert('Failed to download report. Please try again.');
  //   }
  // };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-gray-200 border-t-teal-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading your results...</p>
        </div>
      </div>
    );
  }

  if (error || !analysisResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Unable to Load Results</h2>
          <p className="text-gray-600 mb-8">{error || 'Results not found'}</p>
          <button
            onClick={() => navigate('/analyze_my_resume')}
            className="px-8 py-3 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all"
          >
            Start New Analysis
          </button>
        </div>
      </div>
    );
  }

  const content = (
    <>
    
    <div className="min-h-screen py-12 px-6">
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.6s ease-out forwards;
        }
        .stagger-1 { animation-delay: 0.1s; opacity: 0; }
        .stagger-2 { animation-delay: 0.2s; opacity: 0; }
        .stagger-3 { animation-delay: 0.3s; opacity: 0; }
        .stagger-4 { animation-delay: 0.4s; opacity: 0; }
      `}</style>

      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8 animate-fade-in">          
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full mb-4">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span className="text-emerald-700 text-sm font-medium">Analysis Complete</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3">
              Your Resume Analysis
            </h1>
            <p className="text-lg text-gray-600">Here's how your resume matches the job requirements</p>
          </div>
        </div>

        {/* Score Card */}
        <div className="bg-white rounded-3xl shadow-lg p-8 lg:p-12 mb-8 animate-fade-in">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Circular Score */}
            <div className="flex justify-center relative">
              <svg className="w-48 h-48" style={{ transform: 'rotate(-90deg)' }} viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="85" fill="none" stroke="#e5e7eb" strokeWidth="12" />
                <circle
                  cx="100"
                  cy="100"
                  r="85"
                  fill="none"
                  stroke="url(#scoreGradient)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray="534.07"
                  strokeDashoffset={534.07 - (analysisResult.score / 10) * 534.07}
                  style={{ transition: 'stroke-dashoffset 1.5s ease-in-out' }}
                />
                <defs>
                  <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0d9488" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
                <div className="text-6xl font-bold text-gray-900">{analysisResult.score}</div>
                <div className="text-sm text-gray-500 font-medium mt-1">out of 10</div>
              </div>
            </div>

            {/* Score Details */}
            <div className="space-y-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Overall Match Score</h3>
                <p className="text-gray-600">Your resume shows strong alignment with the job requirements</p>
              </div>
              
              <div className="space-y-4">
                {/* Matching Skills Bar */}
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-gray-700">Matching Skills</span>
                    <span className="font-semibold text-teal-600">
                      {analysisResult.matchingSkills.length}/{analysisResult.matchingSkills.length + analysisResult.missingSkills.length}
                    </span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full transition-all duration-1000"
                      style={{ width: `${analysisResult.matchingPercentage*10}%` }}
                    />
                  </div>
                </div>

                {/* Completeness Bar */}
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-gray-700">Resume Completeness</span>
                    <span className="font-semibold text-violet-600">{analysisResult.completeness}%</span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-purple-500 rounded-full transition-all duration-1000"
                      style={{ width: `${analysisResult.completeness}%` }}
                    />
                  </div>
                </div>

                {/* Experience Match Bar */}
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-gray-700">Experience Match</span>
                    <span className="font-semibold text-amber-600">{analysisResult.experienceMatch}%</span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-1000"
                      style={{ width: `${analysisResult.experienceMatch}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Skills Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Matching Skills */}
          <div className="bg-white rounded-2xl shadow-lg p-8 animate-fade-in stagger-1">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Matching Skills</h3>
                <p className="text-sm text-gray-500">Skills you already have</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {analysisResult.matchingSkills.map((skill, index) => (
                <span
                  key={index}
                  className="px-4 py-2 bg-teal-50 text-teal-700 text-sm font-medium rounded-lg"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Missing Skills */}
          <div className="bg-white rounded-2xl shadow-lg p-8 animate-fade-in stagger-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center">
                <XCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Missing Skills</h3>
                <p className="text-sm text-gray-500">Skills to consider adding</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {analysisResult.missingSkills.map((skill, index) => (
                <span
                  key={index}
                  className="px-4 py-2 bg-rose-50 text-rose-700 text-sm font-medium rounded-lg"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Suggestions */}
        <div className="bg-white rounded-3xl shadow-lg p-8 lg:p-12 mb-8 animate-fade-in stagger-3">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Improvement Suggestions</h3>
              <p className="text-sm text-gray-500">Actionable steps to improve your resume</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {analysisResult.suggestions.map((suggestion, index) => (
              <div
                key={index}
                className="p-6 rounded-2xl border border-gray-100 hover:border-teal-200 hover:shadow-md transition-all"
              >
                <h4 className="font-semibold text-gray-900 mb-2">{suggestion.title}</h4>
                <p className="text-sm text-gray-600 leading-relaxed">{suggestion.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in stagger-4">
          {/* <button
            onClick={downloadReport}
            className="px-8 py-4 rounded-full bg-gray-900 text-white font-semibold hover:bg-gray-800 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
          >
            <Download className="w-5 h-5" />
            Download Report
          </button> */}

          <button
            onClick={() => navigate('/analyze-resume')}
            className="px-8 py-4 rounded-full bg-white border-2 border-gray-300 text-gray-900 font-semibold hover:bg-gray-50 hover:border-gray-400 transition-all"
          >
            Analyze Another Resume
          </button>
        </div>
      </div>
    </div>

    </>
  );

  return isAuthenticated ? (
  <DashboardLayout>{content}</DashboardLayout>
) : (
  <>
    <Navigation />
    {content}
  </>
  );


}

export default ResultsPage;