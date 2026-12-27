
export interface userData{
  user_id:string,
  name:string,
  email:string,
  jwt_token:string,
  is_superuser?:boolean,
}

export type AuthStore = {
  user: userData | null;
  isAuthenticated: boolean;
  login: (user: userData) => void;
  updateUser: (changes: Partial<userData>) => void;
  logout: () => void;
};

export interface signupData{
  full_name:string,
  email:string,
  password:string,
}

export interface loginData{
  email:string,
  password:string,
}

export interface AiEdit {
  id: string;
  original: string;
  suggested: string;
  reason: string;
}

export interface AiReview {
  overview: string;
  edits: AiEdit[];
}

export interface AiAccess {
  available: boolean;
  source: 'own' | 'shared' | null;
  remaining_today: number | null;
  own_key: string | null;
}

export interface JobRole {
  name: string;
  display_name: string;
}

export interface AnalysisSummary {
  id: string;
  report_id: string;
  status: string;
  title: string | null;
  score: number;
  matching_percentage: number;
  ats_score: number | null;
  created_at: string;
}

export interface AnalysisReport {
  report_id: string;
  status: string;
  title: string | null;
  result: {
    score: number;
    matchingSkills: string[];
    missingSkills: string[];
    suggestions: { title: string; description: string }[];
    matchingPercentage: number;
    completeness: number;
    experienceMatch: number;
    message: string;
    atsScore: number | null;
    atsChecks: { id: string; label: string; passed: boolean; weight: number; detail: string }[];
    verdict: { level: 'strong' | 'possible' | 'weak' | 'unclear'; title: string; summary: string } | null;
  };
  resume_text: string | null;
  ai_review: AiReview | null;
  created_at: string;
}

export type Template = 'classic' | 'modern' | 'compact';

export interface ResumeData {
  full_name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: { label: string; url: string }[];
  summary: string;
  skills: { category: string; items: string }[];
  experience: { title: string; company: string; location: string; start: string; end: string; bullets: string[] }[];
  projects: { name: string; tech: string; link: string; bullets: string[] }[];
  education: { degree: string; institution: string; location: string; start: string; end: string; grade: string }[];
  certifications: string[];
  achievements: string[];
}

export interface ResumeSummary {
  id: string;
  title: string;
  template: Template;
  updated_at: string;
}

export interface Resume extends ResumeSummary {
  data: ResumeData;
}
