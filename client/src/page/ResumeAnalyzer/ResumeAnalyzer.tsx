import React, { useState, useRef, useEffect } from 'react';
import Navigation from '../LandingPage/Navigation';
import api from '@/api/axiosInstance';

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

const ResumeAnalyzer: React.FC = () => {
  const [currentView, setCurrentView] = useState<'form' | 'loading' | 'results'>('form');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [expertise, setExpertise] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [jobId, setJobId] = useState('');
  const [jobProgress, setJobProgress] = useState({
    scanningPdf: false,
    extractingText: false,
    extractingSkills: false,
    matchingSkills: false,
    done: false,
    result: null,
  });

  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      showToast('File size exceeds 5MB limit', 'error');
      return;
    }

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!allowedTypes.includes(file.type)) {
      showToast('Please upload a PDF, DOC, DOCX, or TXT file', 'error');
      return;
    }

    setSelectedFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const removeFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const showToast = (message: string, type: 'info' | 'error' = 'info') => {
    const toast = document.createElement('div');
    toast.className = `fixed top-6 right-6 px-6 py-4 rounded-xl shadow-lg text-white font-medium z-50 ${type === 'error' ? 'bg-red-500' : 'bg-teal-600'
      }`;
    toast.textContent = message;
    toast.style.animation = 'slideUp 0.6s ease-out forwards';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!jobDescription.trim()) {
      showToast('Please enter a job description', 'error');
      return;
    }

    if (!resumeText.trim() && !selectedFile) {
      showToast('Please upload a resume or paste resume text', 'error');
      return;
    }

    setCurrentView('loading');

    try {
      const formData = new FormData();
      if (selectedFile) {
        formData.append('resume_file', selectedFile);
      }
      formData.append('resume_text', resumeText);
      formData.append('job_description', jobDescription);
      formData.append('expertise', expertise);
      console.log(formData)
      const response = await api.post('/api/analyze-resume', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      console.log(response.data.message)
      showToast(response.data.message, "info");
      // setTimeout(() => {
      //   const mockResult: AnalysisResult = {
      //     score: 8.2,
      //     matchingSkills: ['Python', 'JavaScript', 'React', 'Node.js', 'SQL', 'Git', 'TypeScript', 'REST APIs', 'MongoDB', 'Express', 'HTML/CSS', 'Agile'],
      //     missingSkills: ['Docker', 'Kubernetes', 'AWS'],
      //     suggestions: [
      //       {
      //         title: 'Add Cloud Platform Experience',
      //         description: "The job requires AWS experience. Consider adding your AWS certifications or any cloud projects you've worked on.",
      //       },
      //       {
      //         title: 'Highlight DevOps Skills',
      //         description: 'Mention your experience with Docker and CI/CD pipelines more prominently in your technical skills section.',
      //       },
      //       {
      //         title: 'Quantify Your Achievements',
      //         description: 'Add metrics to your accomplishments (e.g., "Improved application performance by 40%" instead of "Improved application performance").',
      //       },
      //       {
      //         title: 'Update Technical Skills Section',
      //         description: 'Include Kubernetes in your skills list if you have any experience, even if minimal. The job posting mentions it as a preferred skill.',
      //       },
      //     ],
      //     matchingPercentage: 80,
      //     completeness: 85,
      //     experienceMatch: 90,
      //   };
      //   setAnalysisResult(mockResult);
      //   setCurrentView('results');
      // }, 3000);


      // setAnalysisResult(response.data);
      // setCurrentView('results');
      setJobId(response.data.job_id);
    } catch (error) {
      console.error('Analysis error:', error);
      showToast('An error occurred during analysis. Please try again.', 'error');
      setCurrentView('form');
    }
  };


  useEffect(() => {
    if (!jobId) return;
    console.log("Connecting to WebSocket for jobId:", jobId);
    const ws = new WebSocket(`ws://localhost:8000/ws/jobs/${jobId}`);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log("WebSocket message received:", data);
      switch (data.step) {
        case "scanning_pdf":
          setJobProgress(prev => ({ ...prev, scanningPdf: true }));
          console.log("scanning pdf");
          break;
        case "extracting_text":
          setJobProgress(prev => ({ ...prev, extractingText: true }));
          console.log("extracting text");
          break;
        case "extracting_skills":
          setJobProgress(prev => ({ ...prev, extractingSkills: true }));
          console.log("extracting skills");
          break;
        case "matching_skills":
          setJobProgress(prev => ({ ...prev, matchingSkills: true }));
          console.log("matching skills");
          break;
        case "done":
          setJobProgress(prev => ({ ...prev, done: true, result: data.result }));
          console.log("job done");
          setAnalysisResult(data.result);
          setCurrentView('results');
          break;
      }
    };

    ws.onerror = (err) => console.error("WebSocket error", err);
    ws.onclose = () => console.log("WebSocket closed");
    return () => ws.close();
  }, [jobId]);


  const resetForm = () => {
    setCurrentView('form');
    setSelectedFile(null);
    setResumeText('');
    setJobDescription('');
    setExpertise('');
    setAnalysisResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const downloadReport = async () => {
    const response = await api.post('/api/download-report', { report_id: "12345" });
    showToast(response.data.message, 'info');
  };


  return (
    <div className="w-full min-h-screen bg-linear-to-br from-gray-50 via-white to-gray-50">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap');
        
        * {
          font-family: 'DM Sans', sans-serif;
        }
        
        .serif-font {
          font-family: 'Instrument Serif', serif;
        }
        
        .gradient-mesh {
          background: 
            radial-gradient(ellipse at 20% 20%, rgba(16, 185, 129, 0.08) 0%, transparent 50%),
            radial-gradient(ellipse at 80% 80%, rgba(6, 182, 212, 0.06) 0%, transparent 50%),
            radial-gradient(ellipse at 50% 50%, rgba(245, 245, 245, 1) 0%, rgba(250, 250, 250, 1) 100%);
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        .animate-slide-up {
          animation: slideUp 0.6s ease-out forwards;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out forwards;
        }
        
        .animate-scale-in {
          animation: scaleIn 0.5s ease-out forwards;
        }
        
        .smooth-shadow {
          box-shadow: 0 1px 2px rgba(0,0,0,0.02), 
                      0 4px 8px rgba(0,0,0,0.02), 
                      0 8px 16px rgba(0,0,0,0.03);
        }
        
        .spinner {
          border: 3px solid #f3f4f6;
          border-top: 3px solid #0d9488;
          border-radius: 50%;
          width: 40px;
          height: 40px;
          animation: spin 1s linear infinite;
        }
        
        .skill-tag {
          animation: slideUp 0.4s ease-out forwards;
          opacity: 0;
        }
        
        ${Array.from({ length: 12 }, (_, i) => `
          .stagger-${i + 1} { animation-delay: ${(i + 1) * 0.1}s; }
        `).join('\n')}
      `}</style>

      {/* Navigation */}
      <Navigation />

      {/* Main Content */}
      <main className="w-full px-6 py-12 lg:px-12">
        <div className="max-w-5xl mx-auto">
          {/* Form Section */}
          {currentView === 'form' && (
            <div className="animate-fade-in">
              <div className="text-center mb-12">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full mb-6">
                  <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></span>
                  <span className="text-teal-700 text-sm font-medium">AI-Powered Analysis</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                  Analyze Your <span className="serif-font italic bg-linear-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Resume</span>
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  Upload your resume and job description. Our AI will analyze skill matches, gaps, and provide actionable feedback.
                </p>
              </div>

              <div className="bg-white rounded-3xl smooth-shadow p-8 lg:p-12">
                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Resume Upload */}
                  <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-900">
                      Upload Your Resume <span className="text-red-500">*</span>
                    </label>
                    <div
                      className={`rounded-2xl p-8 cursor-pointer transition-all border-2 border-dashed ${isDragging ? 'border-teal-600 bg-teal-50' : 'border-gray-300 hover:border-teal-600 hover:bg-teal-50/30'
                        }`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.txt"
                        className="hidden"
                        onChange={handleFileInputChange}
                      />
                      {!selectedFile ? (
                        <div className="text-center">
                          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-linear-to-br from-teal-50 to-cyan-50 flex items-center justify-center">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0d9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="17 8 12 3 7 8" />
                              <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                          </div>
                          <p className="text-gray-900 font-medium mb-1">Drop your resume here or click to browse</p>
                          <p className="text-sm text-gray-500">PDF, DOC, DOCX, or TXT • Max 5MB</p>
                        </div>
                      ) : (
                        <div className="p-4 bg-teal-50 rounded-xl flex items-center gap-3">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0d9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                          <span className="text-sm font-medium text-teal-900 flex-1">{selectedFile.name}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile();
                            }}
                            className="text-teal-600 hover:text-teal-700"
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">Or paste your resume text in the field below</p>
                    <textarea
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      rows={6}
                      placeholder="Paste your resume content here as an alternative to file upload..."
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none"
                    />
                  </div>

                  {/* Job Description */}
                  <div className="space-y-3">
                    <label htmlFor="job-description" className="block text-sm font-semibold text-gray-900">
                      Job Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="job-description"
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      rows={8}
                      required
                      placeholder="Paste the full job description here...

Example:
We are looking for a Senior Frontend Developer with 3+ years of experience in React, TypeScript, and modern web technologies. Experience with Node.js, REST APIs, and cloud platforms is a plus..."
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none"
                    />
                  </div>

                  {/* Expertise */}
                  <div className="space-y-3">
                    <label htmlFor="expertise" className="block text-sm font-semibold text-gray-900">
                      Your Expertise & Additional Details
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Tell us about your key skills, years of experience, certifications, or any other relevant information
                    </p>
                    <textarea
                      id="expertise"
                      value={expertise}
                      onChange={(e) => setExpertise(e.target.value)}
                      rows={5}
                      placeholder="Example:
• 4 years of experience in full-stack development
• Proficient in Python, JavaScript, React, and Django
• AWS Certified Solutions Architect
• Strong background in machine learning and data analysis
• Experience leading teams of 5+ developers"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4">
                    <button
                      type="submit"
                      className="w-full px-8 py-4 bg-linear-to-r from-teal-600 to-cyan-600 text-white font-semibold rounded-full hover:shadow-lg hover:shadow-teal-500/25 transition-all flex items-center justify-center gap-2"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                        <line x1="12" y1="22.08" x2="12" y2="12" />
                      </svg>
                      <span>Analyze My Resume</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Loading Section */}
          {currentView === 'loading' && (
            <div className="bg-white rounded-3xl smooth-shadow p-12 text-center">
              <div className="spinner mx-auto mb-6"></div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Analyzing Your Resume...</h2>
              <p className="text-gray-600 mb-8">Our AI is comparing your skills with the job requirements</p>

              <div>
                {jobProgress.scanningPdf && <p>Scanning PDF...</p>}
                {jobProgress.extractingText && <p>Extracting text...</p>}
                {jobProgress.extractingSkills && <p>Extracting skills...</p>}
                {jobProgress.matchingSkills && <p>Matching skills...</p>}
                {jobProgress.done && <p>Analysis complete!</p>}
              </div>

              <div className="max-w-md mx-auto space-y-3">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <div className="w-5 h-5 rounded-full bg-teal-500 flex items-center justify-center shrink-0">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <span>Extracting skills from resume</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <div className="w-5 h-5 rounded-full bg-teal-500 flex items-center justify-center shrink-0">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <span>Analyzing job description requirements</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <div className="w-5 h-5 rounded-full border-2 border-teal-500 shrink-0 animate-pulse"></div>
                  <span>Computing skill gap analysis</span>
                </div>
              </div>
            </div>
          )}

          {/* Results Section */}
          {currentView === 'results' && analysisResult && (
            <div className="space-y-8">
              {/* Header */}
              <div className="text-center animate-fade-in">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full mb-4">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <span className="text-emerald-700 text-sm font-medium">Analysis Complete</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Your Resume Analysis</h2>
                <p className="text-gray-600">Here's how your resume matches the job requirements</p>
              </div>

              {/* Score Card */}
              <div className="bg-white rounded-3xl smooth-shadow p-8 lg:p-12 animate-scale-in">
                <div className="grid md:grid-cols-2 gap-12 items-center">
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

                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">Overall Match Score</h3>
                      <p className="text-gray-600">Your resume shows strong alignment with the job requirements</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="font-medium text-gray-700">Matching Skills</span>
                          <span className="font-semibold text-teal-600">
                            {analysisResult.matchingSkills.length}/{analysisResult.matchingSkills.length + analysisResult.missingSkills.length}
                          </span>
                        </div>
                        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-linear-to-r from-teal-500 to-cyan-500 rounded-full transition-all duration-1000"
                            style={{ width: `${analysisResult.matchingPercentage}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="font-medium text-gray-700">Resume Completeness</span>
                          <span className="font-semibold text-violet-600">{analysisResult.completeness}%</span>
                        </div>
                        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-linear-to-r from-violet-500 to-purple-500 rounded-full transition-all duration-1000"
                            style={{ width: `${analysisResult.completeness}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="font-medium text-gray-700">Experience Match</span>
                          <span className="font-semibold text-amber-600">{analysisResult.experienceMatch}%</span>
                        </div>
                        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-linear-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-1000"
                            style={{ width: `${analysisResult.experienceMatch}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Skills Analysis Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Matching Skills */}
                <div className="bg-white rounded-2xl smooth-shadow p-8 animate-slide-up">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-linear-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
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
                        className={`skill-tag stagger-${(index % 6) + 1} px-4 py-2 bg-teal-50 text-teal-700 text-sm font-medium rounded-lg`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Missing Skills */}
                <div className="bg-white rounded-2xl smooth-shadow p-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-linear-to-br from-rose-500 to-pink-500 flex items-center justify-center">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="15" y1="9" x2="9" y2="15" />
                        <line x1="9" y1="9" x2="15" y2="15" />
                      </svg>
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
                        className={`skill-tag stagger-${(index % 6) + 1} px-4 py-2 bg-rose-50 text-rose-700 text-sm font-medium rounded-lg`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Suggestions */}
              <div className="bg-white rounded-3xl smooth-shadow p-8 lg:p-12 animate-fade-in">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 3v18" />
                      <path d="M3 12h18" />
                    </svg>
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
                      className="p-6 rounded-2xl border border-gray-100 hover:border-teal-200 transition-all animate-slide-up"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <h4 className="font-semibold text-gray-900 mb-2">
                        {suggestion.title}
                      </h4>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {suggestion.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
                <button
                  onClick={downloadReport}
                  className="px-8 py-4 rounded-full bg-gray-900 text-white font-semibold hover:bg-gray-800 transition-all flex items-center justify-center gap-2"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Download Report
                </button>

                <button
                  onClick={resetForm}
                  className="px-8 py-4 rounded-full bg-white border border-gray-300 text-gray-900 font-semibold hover:bg-gray-50 transition-all"
                >
                  Analyze Another Resume
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ResumeAnalyzer;
