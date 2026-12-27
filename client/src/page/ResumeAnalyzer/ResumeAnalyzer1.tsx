import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Briefcase, Sparkles, CheckCircle, XCircle, Target, BarChart3 } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { errorMessage, jobSocketUrl } from '@/api/axiosInstance';
import type { JobRole } from '@/types/types';
import Navigation from '../LandingPage/Navigation';
import Footer from '../LandingPage/Footer';
import DashboardLayout from '../Dashboard/Dashboard_Layout';
import { useAuthStore } from '@/store/useAuthStore';


interface FormValues {
  selectedFile: File | null;
  resumeText: string;
  jobDescription: string;
  jobRole: string;
  expertise: string;
}

const ResumeUploadSection = ({ 
  selectedFile, 
  setSelectedFile, 
  resumeText, 
  setResumeText,
  fileInputRef 
}: {
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  resumeText: string;
  setResumeText: (text: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (file: File) => {
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error('File size exceeds 5MB limit');
      return;
    }

    // Checked by name: browsers do not agree on the type of a .docx file.
    if (!/\.(pdf|docx|txt)$/i.test(file.name)) {
      toast.error('Please upload a PDF, DOCX, or TXT file');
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
          accept=".pdf,.docx,.txt"
          className="hidden"
          onChange={handleFileInputChange}
        />
        {!selectedFile ? (
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-50 flex items-center justify-center">
              <Upload className="w-8 h-8 text-teal-600" />
            </div>
            <p className="text-gray-900 font-medium mb-1">Drop your resume here or click to browse</p>
            <p className="text-sm text-gray-500">PDF, DOCX, or TXT • Max 5MB</p>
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

const AnalysisForm = ({ onSubmit, isAuthenticated }: { onSubmit: (values: FormValues) => void; isAuthenticated: boolean }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [expertise, setExpertise] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
      const fetchJobRoles = async () => {
        try {
          const response = await api.get('/api/roles');
          setJobRoles(response.data.roles);
        } catch (error) {
          toast.error(await errorMessage(error, 'Could not load the job roles.'));
        }
      };

      fetchJobRoles();
    }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!jobRole) {
      toast.error('Please select a job role');
      return;
    }

    if (!jobDescription.trim()) {
      toast.error('Please enter a job description');
      return;
    }

    if (!resumeText.trim() && !selectedFile) {
      toast.error('Please upload a resume or paste resume text');
      return;
    }

    onSubmit({
      selectedFile,
      resumeText,
      jobDescription,
      jobRole,
      expertise
    });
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
              <option key={role.name} value={role.name}>{role.display_name}</option>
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
            <strong>Free Trial:</strong> Analyses are limited without an account. 
            <a href="/signin" className="ml-1 underline font-semibold hover:text-amber-900">
              Sign in
            </a> to save your results and get AI edits.
          </p>
        </div>
      )}
    </form>
  );
};

const STEPS = [
  { key: 'scanning_pdf', label: 'Scanning document...', icon: FileText },
  { key: 'extracting_text', label: 'Extracting content...', icon: FileText },
  { key: 'extracting_skills', label: 'Identifying skills...', icon: Target },
  { key: 'matching_skills', label: 'Matching requirements...', icon: BarChart3 },
];

const LoadingScreen = ({ step }: { step: string }) => {
  const current = step === 'done' ? STEPS.length : STEPS.findIndex((s) => s.key === step);

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-3xl shadow-lg p-12 text-center">
          <div className="w-20 h-20 mx-auto mb-6 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full animate-ping opacity-20"></div>
            <div className="relative w-20 h-20 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full flex items-center justify-center">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-3">Analyzing Your Resume...</h2>
          <p className="text-gray-600 mb-8" role="status">
            {current < 0 ? 'Waiting for a free worker' : 'Comparing your skills with the job requirements'}
          </p>

          <div className="space-y-4">
            {STEPS.map(({ key, label, icon: Icon }, index) => (
              <div key={key} className="flex items-center gap-3 text-sm">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                  index < current ? 'bg-teal-500' : index === current ? 'bg-teal-500 animate-pulse' : 'bg-gray-200'
                }`}>
                  {index < current ? <CheckCircle className="w-5 h-5 text-white" />
                    : <Icon className={`w-4 h-4 ${index === current ? 'text-white' : 'text-gray-400'}`} />}
                </div>
                <span className={index <= current ? 'text-gray-900 font-medium' : 'text-gray-500'}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const ResumeAnalyzer = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const [currentView, setCurrentView] = useState<'form' | 'loading'>('form');
  const [jobId, setJobId] = useState('');
  const [step, setStep] = useState('queued');
  const [freeLeft, setFreeLeft] = useState<number | null>(null);

  useEffect(() => {
    if (isAuthenticated) return;
    api.get('/api/guest-limit').then((r) => setFreeLeft(r.data.remaining)).catch(() => {});
  }, [isAuthenticated, currentView]);

  const handleSubmit = async (values: FormValues) => {
    setStep('queued');
    setCurrentView('loading');
    try {
      const data = new FormData();
      if (values.selectedFile) data.append('resume_file', values.selectedFile);
      data.append('resume_text', values.resumeText);
      data.append('job_description', values.jobDescription);
      data.append('role', values.jobRole);
      data.append('expertise', values.expertise);
      const response = await api.post('/api/analyze-resume', data, { timeout: 60000 });
      setJobId(response.data.job_id);
    } catch (error) {
      toast.error(await errorMessage(error));
      setCurrentView('form');
    }
  };

  useEffect(() => {
    if (!jobId) return;
    let finished = false;

    const update = (status: string, message: string | null) => {
      if (finished) return;
      setStep(status);
      if (status === 'done') {
        finished = true;
        navigate(`/results/${jobId}`, { replace: true });
      } else if (status === 'error') {
        finished = true;
        toast.error(message || 'The analysis failed. Please try again.', { autoClose: 8000 });
        setJobId('');
        setCurrentView('form');
      }
    };

    const ws = new WebSocket(jobSocketUrl(jobId));
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      update(data.step, data.message);
    };
    // Live updates can be blocked by a proxy, so also ask now and then.
    const poll = setInterval(() => {
      api.get(`/api/v1/resume-analysis/report/${jobId}/status`)
        .then((r) => update(r.data.status, r.data.message))
        .catch(() => {});
    }, 4000);

    return () => {
      finished = true;
      clearInterval(poll);
      ws.close();
    };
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

      {currentView === 'form' && (
        <div className="w-full px-6 py-12 lg:px-12">
          <div className="max-w-5xl mx-auto" style={{marginTop:"-2rem"}}>
            <div className="animate-fade-in">
              <div className="text-center mb-12">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full mb-6">
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
                  <span className="text-teal-700 text-sm font-medium">ATS Check & Skill Match</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                  Analyze Your <span className="serif-font italic bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Resume</span>
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  Upload your resume and job description. See whether it gets past an ATS, how well you fit the job, and what to fix.
                </p>
                {!isAuthenticated && freeLeft !== null && (
                  <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 rounded-full">
                    <span className="text-sm text-amber-800">
                      <strong>{freeLeft}</strong> free {freeLeft === 1 ? 'analysis' : 'analyses'} left today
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
        <LoadingScreen step={step} />
      )}
    </div>
  );
};

const ResumeAnalyzer1 = () =>{
    const {isAuthenticated} = useAuthStore();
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