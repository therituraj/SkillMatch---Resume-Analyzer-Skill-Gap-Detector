import { useEffect, useState } from "react";
import { Calendar, ChevronRight, FileText, Sparkles, Award, Target, Zap } from "lucide-react";
import api from "@/api/axiosInstance";
import {Link, useNavigate } from "react-router-dom";

interface Analysis {
  id: string;
  report_id: string;
  score: number;
  matching_percentage: number;
  created_at: string;
}

const TableView = () => {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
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

  const getScoreBarColor = (score: number) => {
    if (score >= 80) return "bg-gradient-to-r from-emerald-500 to-teal-500";
    if (score >= 60) return "bg-gradient-to-r from-amber-500 to-orange-500";
    return "bg-gradient-to-r from-rose-500 to-pink-500";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { label: "Excellent", color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: Award };
    if (score >= 60) return { label: "Good", color: "bg-amber-100 text-amber-700 border-amber-200", icon: Target };
    return { label: "Needs Work", color: "bg-rose-100 text-rose-700 border-rose-200", icon: Zap };
  };

  const handleViewDetails = (reportId: string) => {
    navigate(`/results/${reportId}`);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <div className="h-6 w-48 bg-gray-200 rounded animate-pulse"></div>
        </div>
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  if (analyses.length === 0) {
    return (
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
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-slate-50 to-gray-50">
        <h2 className="text-xl font-semibold text-gray-900">Analysis Results</h2>
        <p className="text-sm text-gray-600 mt-1">
          Showing {analyses.length} {analyses.length === 1 ? 'analysis' : 'analyses'}
        </p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Report ID
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Score
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Match %
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {analyses.map((analysis, index) => {
              const badge = getScoreBadge(analysis.score);
              const BadgeIcon = badge.icon;
              
              return (
                <tr 
                  key={analysis.id} 
                  className="hover:bg-slate-50 transition-colors"
                  style={{
                    animation: `fadeIn 0.3s ease-out ${index * 0.05}s backwards`
                  }}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-semibold text-gray-900">{analysis.report_id}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="w-4 h-4" />
                      {new Date(analysis.created_at).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${badge.color}`}>
                      <BadgeIcon className="w-3 h-3" />
                      {badge.label}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-3">
                      <div className="w-24 bg-gray-200 rounded-full h-2.5 shadow-inner">
                        <div
                          className={`h-2.5 rounded-full transition-all ${getScoreBarColor(analysis.score)}`}
                          style={{ width: `${analysis.score*10}%` }}
                        ></div>
                      </div>
                      <span className="font-semibold text-gray-900 min-w-[55px]">
                        {analysis.score.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-3">
                      <div className="w-24 bg-teal-100 rounded-full h-2.5 shadow-inner">
                        <div
                          className="h-2.5 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all"
                          style={{ width: `${analysis.matching_percentage*10}%` }}
                        ></div>
                      </div>
                      <span className="font-semibold text-teal-900 min-w-[55px]">
                        {analysis.matching_percentage}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => handleViewDetails(analysis.report_id)}
                      className="inline-flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-sm font-medium rounded-lg hover:shadow-lg hover:scale-105 transition-all"
                    >
                      View Details
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default TableView;