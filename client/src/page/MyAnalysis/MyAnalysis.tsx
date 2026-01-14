import { useEffect, useState } from "react";
import { FileText, TrendingUp, Calendar, ChevronRight, Search, Filter, Sparkles, Target, Zap, Award } from "lucide-react";
import api from "@/api/axiosInstance";
import {Link, useNavigate } from "react-router-dom";

interface Analysis {
  id: string;
  report_id: string;
  score: number;
  matching_percentage: number;
  created_at: string;
}

const MyAnalysis = () => {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterScore, setFilterScore] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/api/v1/resume-analysis');
        const dataArray = Array.isArray(response.data) ? response.data : response.data.analyses || [];
        setAnalyses(dataArray);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching analyses:", error);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getScoreColor = (score: number) => {
    if (score >= 80) return "from-emerald-500 to-teal-500";
    if (score >= 60) return "from-amber-500 to-orange-500";
    return "from-rose-500 to-pink-500";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { label: "Excellent", color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: Award };
    if (score >= 60) return { label: "Good", color: "bg-amber-100 text-amber-700 border-amber-200", icon: Target };
    return { label: "Needs Work", color: "bg-rose-100 text-rose-700 border-rose-200", icon: Zap };
  };

  const filteredAnalyses = analyses.filter(analysis => {
    const matchesSearch = analysis.report_id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = 
      filterScore === 'all' || 
      (filterScore === 'high' && analysis.score >= 80) ||
      (filterScore === 'medium' && analysis.score >= 60 && analysis.score < 80) ||
      (filterScore === 'low' && analysis.score < 60);
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: analyses.length,
    avgScore: analyses.length > 0 ? (analyses.reduce((sum, a) => sum + a.score, 0) / analyses.length).toFixed(1) : 0,
    avgMatching: analyses.length > 0 ? Math.round(analyses.reduce((sum, a) => sum + a.matching_percentage, 0) / analyses.length) : 0
  };

  const handleViewDetails = (reportId: string) => {
    navigate(`/results/${reportId}`);
  };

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
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 20px rgba(20, 184, 166, 0.3); }
          50% { box-shadow: 0 0 30px rgba(20, 184, 166, 0.5); }
        }
        
        .animate-slide-up {
          animation: slideUp 0.6s ease-out forwards;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out forwards;
        }
        
        .animate-scale-in {
          animation: scaleIn 0.4s ease-out forwards;
        }
        
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
        
        .animate-glow {
          animation: glow 2s ease-in-out infinite;
        }
        
        .skeleton {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 2000px 100%;
          animation: shimmer 2s infinite;
        }
        
        .card-hover {
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
        }
        
        .card-hover::before {
          content: '';
          position: absolute;
          inset: -2px;
          background: linear-gradient(135deg, rgba(20, 184, 166, 0.1), rgba(6, 182, 212, 0.1));
          border-radius: inherit;
          opacity: 0;
          transition: opacity 0.4s ease;
          z-index: -1;
        }
        
        .card-hover:hover {
          transform: translateY(-8px) scale(1.01);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 0 40px -10px rgba(20, 184, 166, 0.2);
        }
        
        .card-hover:hover::before {
          opacity: 1;
        }
        
        .gradient-border {
          position: relative;
          background: white;
          border-radius: 1rem;
        }
        
        .gradient-border::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 1rem;
          padding: 2px;
          background: linear-gradient(135deg, #14b8a6, #06b6d4);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
        }
      `}</style>

      <div className="w-full px-6 py-12 lg:px-12 max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="animate-fade-in mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-full mb-6 border border-teal-200/50">
            <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
            <span className="text-teal-700 text-sm font-medium">Your Resume Journey</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4 leading-tight">
            My <span className="serif-font italic bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600 bg-clip-text text-transparent">Analyses</span>
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl leading-relaxed">
            Track your resume optimization progress and view detailed analysis reports
          </p>
        </div>

        {/* Stats Cards */}
        {!loading && analyses.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-slide-up">
            <div className="bg-gradient-to-br from-white to-teal-50/30 rounded-2xl p-6 shadow-lg border border-teal-100/50 card-hover">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 text-sm font-semibold uppercase tracking-wider">Total Analyses</span>
                <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                  <FileText className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-1">{stats.total}</p>
              <p className="text-sm text-gray-500 font-medium">All time records</p>
            </div>
            
            <div className="bg-gradient-to-br from-white to-amber-50/30 rounded-2xl p-6 shadow-lg border border-amber-100/50 card-hover">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 text-sm font-semibold uppercase tracking-wider">Average Score</span>
                <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-4xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent mb-1">{stats.avgScore}%</p>
              <p className="text-sm text-gray-500 font-medium">Overall performance</p>
            </div>
            
            <div className="bg-gradient-to-br from-white to-purple-50/30 rounded-2xl p-6 shadow-lg border border-purple-100/50 card-hover">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 text-sm font-semibold uppercase tracking-wider">Avg Match Rate</span>
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-1">{stats.avgMatching}%</p>
              <p className="text-sm text-gray-500 font-medium">Skill alignment</p>
            </div>
          </div>
        )}

        {/* Search and Filter */}
        {!loading && analyses.length > 0 && (
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 mb-8 animate-slide-up" style={{animationDelay: '0.1s'}}>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative group">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-teal-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Search by Report ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all font-medium"
                />
              </div>
              
              <div className="flex items-center gap-3 px-4 py-3.5 border-2 border-gray-200 rounded-xl bg-white hover:border-teal-300 transition-all">
                <Filter className="w-5 h-5 text-teal-500" />
                <select
                  value={filterScore}
                  onChange={(e) => setFilterScore(e.target.value as any)}
                  className="focus:outline-none bg-transparent cursor-pointer font-medium text-gray-700"
                >
                  <option value="all">All Scores</option>
                  <option value="high">High (80+)</option>
                  <option value="medium">Medium (60-79)</option>
                  <option value="low">Low (&lt;60)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                <div className="skeleton h-6 w-48 rounded mb-4"></div>
                <div className="skeleton h-4 w-32 rounded mb-6"></div>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="skeleton h-24 w-full rounded-xl"></div>
                  <div className="skeleton h-24 w-full rounded-xl"></div>
                </div>
                <div className="skeleton h-12 w-full rounded-xl"></div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && analyses.length === 0 && (
          <div className="bg-gradient-to-br from-white to-teal-50/30 rounded-3xl shadow-xl p-12 text-center animate-scale-in border border-teal-100/50">
            <div className="w-24 h-24 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-float">
              <FileText className="w-12 h-12 text-teal-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">No Analyses Yet</h3>
            <p className="text-gray-600 mb-8 max-w-md mx-auto leading-relaxed">
              Start analyzing your resume to see your results here and track your progress over time
            </p>
            <Link to="/analyze_my_resume" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-semibold hover:shadow-2xl hover:scale-105 transition-all">
              Start New Analysis
              <ChevronRight className="w-5 h-5" />
            </Link>
          </div>
        )}

        {/* Analysis Cards */}
        {!loading && filteredAnalyses.length > 0 && (
          <div className="space-y-6">
            {filteredAnalyses.map((analysis, index) => {
              const badge = getScoreBadge(analysis.score);
              const BadgeIcon = badge.icon;
              
              return (
                <div
                  key={analysis.id}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden card-hover animate-slide-up"
                  style={{animationDelay: `${index * 0.1}s`}}
                >
                  <div className="p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3 flex-wrap">
                          <h2 className="text-2xl font-bold text-gray-900">{analysis.report_id}</h2>
                          <span className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold border-2 ${badge.color}`}>
                            <BadgeIcon className="w-3.5 h-3.5" />
                            {badge.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-500 text-sm font-medium">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(analysis.created_at).toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      {/* Score Card */}
                      <div className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100 rounded-2xl p-6 border border-gray-200 shadow-sm">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-gray-200/20 to-transparent rounded-full -mr-16 -mt-16"></div>
                        <div className="relative">
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-sm font-bold text-gray-700 uppercase tracking-wider">Overall Score</span>
                            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center shadow-md">
                              <TrendingUp className="w-5 h-5 text-white" />
                            </div>
                          </div>
                          <div className="flex items-end gap-2 mb-4">
                            <span className="text-5xl font-black bg-gradient-to-r from-gray-700 to-gray-900 bg-clip-text text-transparent">
                              {analysis.score.toFixed(1)}
                            </span>
                            <span className="text-gray-500 mb-2 font-semibold text-lg">/ 100</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-3 shadow-inner">
                            <div
                              className={`h-3 rounded-full bg-gradient-to-r ${getScoreColor(analysis.score)} transition-all duration-500 shadow-md`}
                              style={{ width: `${analysis.score*10}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      {/* Match Percentage Card */}
                      <div className="relative overflow-hidden bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 rounded-2xl p-6 border border-teal-200/50 shadow-sm">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-teal-200/20 to-transparent rounded-full -mr-16 -mt-16"></div>
                        <div className="relative">
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-sm font-bold text-teal-700 uppercase tracking-wider">Skill Match</span>
                            <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-lg flex items-center justify-center shadow-md">
                              <Sparkles className="w-5 h-5 text-white" />
                            </div>
                          </div>
                          <div className="flex items-end gap-2 mb-4">
                            <span className="text-5xl font-black bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                              {analysis.matching_percentage}
                            </span>
                            <span className="text-teal-600 mb-2 font-semibold text-lg">%</span>
                          </div>
                          <div className="w-full bg-teal-200/50 rounded-full h-3 shadow-inner">
                            <div
                              className="h-3 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500 shadow-md"
                              style={{ width: `${analysis.matching_percentage*10}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* View Details Button */}
                    <button
                      onClick={() => handleViewDetails(analysis.report_id)}
                      className="flex items-center justify-center gap-2 w-full px-6 py-4 bg-gradient-to-r from-teal-600 via-cyan-600 to-teal-600/50 text-white rounded-xl font-bold hover:shadow-xl transition-all group"
                    >
                      View Detailed Analysis
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* No Results State */}
        {!loading && analyses.length > 0 && filteredAnalyses.length === 0 && (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center animate-scale-in">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No matching analyses found</h3>
            <p className="text-gray-600 mb-6">Try adjusting your search or filter criteria</p>
            <button
              onClick={() => {
                setSearchTerm("");
                setFilterScore('all');
              }}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-400 transition-all"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyAnalysis;