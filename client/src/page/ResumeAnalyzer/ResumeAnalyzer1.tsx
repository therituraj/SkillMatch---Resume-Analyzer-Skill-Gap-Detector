import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Upload, FileText, Briefcase, Sparkles, CheckCircle, XCircle, TrendingUp, Download, ArrowLeft, Target, Award, BarChart3 } from 'lucide-react';
import api from '@/api/axiosInstance';
import Navigation from '../LandingPage/Navigation';
import Footer from '../LandingPage/Footer';
import DashboardLayout from '../Dashboard/Dashboard_Layout';
import { useAuthStore } from '@/store/useAuthStore';


const Toast = ({ message, type = 'info' }: { message: string; type?: 'info' | 'error' | 'success' }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const bgColor = type === 'error' ? 'bg-red-500' : type === 'success' ? 'bg-emerald-500' : 'bg-teal-600';

  return (
    <div className={`fixed top-6 right-6 ${bgColor} text-white px-6 py-4 rounded-xl shadow-lg z-50 animate-slide-up`}>
      {message}
    </div>
  );
};

const JOB_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'Machine Learning Engineer',
  'DevOps Engineer',
  'UI/UX Designer',
  'Product Manager',
  'Business Analyst',
  'Quality Assurance Engineer',
  'Mobile Developer',
  'Cloud Architect',
  'Cybersecurity Specialist',
  'Database Administrator',
  'Other'
];

const ResumeUploadSection = ({ 
  selectedFile, 
  setSelectedFile, 
  resumeText, 
  setResumeText,
  fileInputRef 
}: any) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (file: File) => {
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      alert('File size exceeds 5MB limit');
      return;
    }

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a PDF, DOC, DOCX, or TXT file');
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

  return (
    <div className="space-y-4">
      <label className="block text-sm font-semibold text-gray-900">
        Upload Your Resume
      </label>
      
      <div
        className={`rounded-2xl p-8 cursor-pointer transition-all border-2 border-dashed ${
          isDragging 
            ? 'border-teal-600 bg-teal-50' 
            : 'border-gray-300 hover:border-teal-600 hover:bg-teal-50/30'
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
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-50 flex items-center justify-center">
              <Upload className="w-8 h-8 text-teal-600" />
            </div>
            <p className="text-gray-900 font-medium mb-1">Drop your resume here or click to browse</p>
            <p className="text-sm text-gray-500">PDF, DOC, DOCX, or TXT • Max 5MB</p>
          </div>
        ) : (
          <div className="p-4 bg-teal-50 rounded-xl flex items-center gap-3">
            <FileText className="w-5 h-5 text-teal-600" />
            <span className="text-sm font-medium text-teal-900 flex-1">{selectedFile.name}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeFile();
              }}
              className="text-teal-600 hover:text-teal-700"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-4 bg-white text-gray-500">OR</span>
        </div>
      </div>

      <textarea
        value={resumeText}
        onChange={(e) => setResumeText(e.target.value)}
        rows={6}
        placeholder="Paste your resume content here as an alternative to file upload..."
        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none"
      />
    </div>
  );
};

const AnalysisForm = ({ onSubmit, isAuthenticated }: any) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [jobRoles, setJobRoles] = useState<string[]>([]);
  const [expertise, setExpertise] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
      const fetchJobRoles = async () => {
        try {
          const response = await api.get('/api/roles');
          setJobRoles(response.data.roles);
        } catch (error) {
          console.error('Error fetching job roles:', error);
        }
      };

      fetchJobRoles();
    }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!jobRole) {
      alert('Please select a job role');
      return;
    }

    if (!jobDescription.trim()) {
      alert('Please enter a job description');
      return;
    }

    if (!resumeText.trim() && !selectedFile) {
      alert('Please upload a resume or paste resume text');
      return;
    }

    onSubmit({
      selectedFile,
      resumeText,
      jobDescription,
      jobRole,
      expertise
    });
    // try {
    //   const formData = new FormData();
    //   if (selectedFile) {
    //     formData.append('resume_file', selectedFile);
    //   }
    //   formData.append('resume_text', resumeText);
    //   formData.append('job_description', jobDescription);
    //   formData.append('expertise', expertise);
    //   console.log(formData)
    //   const response = await api.post('/api/analyze-resume', formData, {
    //     headers: {
    //       'Content-Type': 'multipart/form-data',
    //     },
    //   });
    //   console.log("rit",response)
    //   console.log(response.data.message)
    // //   showToast(response.data.message, "info");
    //   // setTimeout(() => {
    //   //   const mockResult: AnalysisResult = {
    //   //     score: 8.2,
    //   //     matchingSkills: ['Python', 'JavaScript', 'React', 'Node.js', 'SQL', 'Git', 'TypeScript', 'REST APIs', 'MongoDB', 'Express', 'HTML/CSS', 'Agile'],
    //   //     missingSkills: ['Docker', 'Kubernetes', 'AWS'],
    //   //     suggestions: [
    //   //       {
    //   //         title: 'Add Cloud Platform Experience',
    //   //         description: "The job requires AWS experience. Consider adding your AWS certifications or any cloud projects you've worked on.",
    //   //       },
    //   //       {
    //   //         title: 'Highlight DevOps Skills',
    //   //         description: 'Mention your experience with Docker and CI/CD pipelines more prominently in your technical skills section.',
    //   //       },
    //   //       {
    //   //         title: 'Quantify Your Achievements',
    //   //         description: 'Add metrics to your accomplishments (e.g., "Improved application performance by 40%" instead of "Improved application performance").',
    //   //       },
    //   //       {
    //   //         title: 'Update Technical Skills Section',
    //   //         description: 'Include Kubernetes in your skills list if you have any experience, even if minimal. The job posting mentions it as a preferred skill.',
    //   //       },
    //   //     ],
    //   //     matchingPercentage: 80,
    //   //     completeness: 85,
    //   //     experienceMatch: 90,
    //   //   };
    //   //   setAnalysisResult(mockResult);
    //   //   setCurrentView('results');
    //   // }, 3000);


    //   // setAnalysisResult(response.data);
    //   // setCurrentView('results');
    // //   setJobId(response.data.job_id);
    // } catch (error) {
    //   console.error('Analysis error:', error);
    // //   showToast('An error occurred during analysis. Please try again.', 'error');
    // //   setCurrentView('form');
    // }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Job Role Selection */}
      <div className="space-y-3">
        <label htmlFor="job-role" className="block text-sm font-semibold text-gray-900">
          Target Job Role <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <Briefcase className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <select
            id="job-role"
            value={jobRole}
            onChange={(e) => setJobRole(e.target.value)}
            required
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm appearance-none bg-white"
          >
            <option value="">Select a job role...</option>
            {jobRoles.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Resume Upload */}
      <ResumeUploadSection
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        resumeText={resumeText}
        setResumeText={setResumeText}
        fileInputRef={fileInputRef}
      />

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
We are looking for a Senior Frontend Developer with 3+ years of experience in React, TypeScript, and modern web technologies..."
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
• AWS Certified Solutions Architect"
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none"
        />
      </div>

      {/* Submit Button */}
      <div className="pt-4">
        <button
          type="submit"
          className="w-full px-8 py-4 bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold rounded-full hover:shadow-lg hover:shadow-teal-500/25 transition-all flex items-center justify-center gap-2"
        >
          <Sparkles className="w-5 h-5" />
          <span>Analyze My Resume</span>
        </button>
      </div>

      {!isAuthenticated && (
        <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="text-sm text-amber-800 text-center">
            <strong>Free Trial:</strong> You have limited analyses remaining. 
            <a href="/signin" className="ml-1 underline font-semibold hover:text-amber-900">
              Sign in
            </a> for unlimited access.
          </p>
        </div>
      )}
    </form>
  );
};

const LoadingScreen = ({ jobProgress }: any) => {
  const steps = [
    { key: 'scanningPdf', label: 'Scanning document...', icon: FileText },
    { key: 'extractingText', label: 'Extracting content...', icon: FileText },
    { key: 'extractingSkills', label: 'Identifying skills...', icon: Target },
    { key: 'matchingSkills', label: 'Matching requirements...', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-200/30 via-white to-teal-500/20 flex items-center justify-center px-6">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-3xl shadow-lg p-12 text-center">
          <div className="w-20 h-20 mx-auto mb-6 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full animate-ping opacity-20"></div>
            <div className="relative w-20 h-20 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full flex items-center justify-center">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Analyzing Your Resume...</h2>
          <p className="text-gray-600 mb-8">Our AI is comparing your skills with the job requirements</p>

          <div className="space-y-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = jobProgress[step.key];
              const isCompleted = index < steps.findIndex(s => jobProgress[s.key] && !jobProgress.done);
              
              return (
                <div key={step.key} className="flex items-center gap-3 text-sm">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    isCompleted 
                      ? 'bg-teal-500' 
                      : isActive 
                        ? 'bg-teal-500 animate-pulse' 
                        : 'bg-gray-200'
                  }`}>
                    {isCompleted || isActive ? (
                      <CheckCircle className="w-5 h-5 text-white" />
                    ) : (
                      <Icon className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  <span className={`${isActive || isCompleted ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const ResumeAnalyzer = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const [currentView, setCurrentView] = useState<'form' | 'loading'>('form');
  const [jobId, setJobId] = useState('');
  const [freeTrialsUsed, setFreeTrialsUsed] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'error' | 'success' } | null>(null);
  const MAX_FREE_TRIALS = 5;

  

  const [jobProgress, setJobProgress] = useState({
    scanningPdf: false,
    extractingText: false,
    extractingSkills: false,
    matchingSkills: false,
    done: false,
  });

  const showToast = (message: string, type: 'info' | 'error' | 'success' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSubmit = async (formData: any) => {
    // Check free trial limit for non-authenticated users
    if (!isAuthenticated && freeTrialsUsed >= MAX_FREE_TRIALS) {
      showToast('Free trial limit reached. Please sign in to continue.', 'error');
      setTimeout(() => navigate('/signin'), 2000);
      return;
    }

    setCurrentView('loading');

    try {
      const data = new FormData();
      if (formData.selectedFile) {
        data.append('resume_file', formData.selectedFile);
      }
      data.append('resume_text', formData.resumeText);
      data.append('job_description', formData.jobDescription);
      data.append('role', formData.jobRole);
      data.append('expertise', formData.expertise);
      
      console.log("user id", user,isAuthenticated)
      if (isAuthenticated && user) {
        data.append('user_id', user.user_id);
      }
      console.log("Submitting analysis request with data:", data);
    //   const response = await api.post('/api/analyze-resume', data);
      const response = await api.post('/api/analyze-resume', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      console.log("Analysis request response:", response);
      showToast(response.data.message, 'info');
      setJobId(response.data.job_id);

      if (!isAuthenticated) {
        setFreeTrialsUsed(prev => prev + 1);
      }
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
          setTimeout(() => {
            setJobProgress(prev => ({ ...prev, scanningPdf: true }));
          }, 500);
          break;
        case "extracting_text":
          setTimeout(() => {
            setJobProgress(prev => ({ ...prev, extractingText: true }));
          }, 1000);
          break;
        case "extracting_skills":
          setTimeout(() => {
            setJobProgress(prev => ({ ...prev, extractingSkills: true }));
          }, 1500);
          break;
        case "matching_skills":
          setTimeout(() => {
            setJobProgress(prev => ({ ...prev, matchingSkills: true }));
          }, 2000);
          break;
        case "done":
          setTimeout(() => {
            setJobProgress(prev => ({ ...prev, done: true }));
            // Navigate to results page after a brief delay
            setTimeout(() => {
              navigate(`/results/${jobId}`,{ replace: true });
            }, 1000);
          }, 2500);
          break;
      }
    };

    ws.onerror = (err) => {
      console.error("WebSocket error", err);
      showToast('Connection error. Please try again.', 'error');
      setCurrentView('form');
    };
    
    ws.onclose = () => console.log("WebSocket closed");
    
    return () => ws.close();
  }, [jobId, navigate]);

  return (
    <div className="min-h-screen">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap');
        
        * {
          font-family: 'DM Sans', sans-serif;
        }
        
        .serif-font {
          font-family: 'Instrument Serif', serif;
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
        
        .animate-slide-up {
          animation: slideUp 0.6s ease-out forwards;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out forwards;
        }
        
        .animate-scale-in {
          animation: scaleIn 0.5s ease-out forwards;
        }
      `}</style>

      {toast && <Toast message={toast.message} type={toast.type} />}

      {currentView === 'form' && (
        <div className="w-full px-6 py-12 lg:px-12">
          <div className="max-w-5xl mx-auto" style={{marginTop:"-2rem"}}>
            <div className="animate-fade-in">
              <div className="text-center mb-12">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full mb-6">
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
                  <span className="text-teal-700 text-sm font-medium">AI-Powered Analysis</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                  Analyze Your <span className="serif-font italic bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Resume</span>
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  Upload your resume and job description. Our AI will analyze skill matches, gaps, and provide actionable feedback.
                </p>
                {!isAuthenticated && (
                  <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 rounded-full">
                    <span className="text-sm text-amber-800">
                      <strong>{MAX_FREE_TRIALS - freeTrialsUsed}</strong> free {MAX_FREE_TRIALS - freeTrialsUsed === 1 ? 'analysis' : 'analyses'} remaining
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl shadow-lg p-8 lg:p-12">
                <AnalysisForm onSubmit={handleSubmit} isAuthenticated={isAuthenticated} />
              </div>
            </div>
          </div>
        </div>
      )}

      {currentView === 'loading' && (
        <LoadingScreen jobProgress={jobProgress} />
      )}
    </div>
  );
};

const ResumeAnalyzer1 = () =>{
    const {user,isAuthenticated} = useAuthStore();
    return (
        <>
            {isAuthenticated ? (
                <>
                    <DashboardLayout>
                        <ResumeAnalyzer/>
                    </DashboardLayout>
                </>
            ) : <>
                <Navigation/>
                <ResumeAnalyzer/>
                <Footer/>
            </>}
        </>
    )
}

export default ResumeAnalyzer1