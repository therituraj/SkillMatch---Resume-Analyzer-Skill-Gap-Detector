import { motion } from "framer-motion";
import { 
  BarChart3,
} from "lucide-react";
import DashboardLayout from "./Dashboard_Layout";
import { useAuthStore } from "@/store/useAuthStore";

// Updated Dashboard Component
const Dashboard = () => {
    const { user } = useAuthStore();
    const User = {
        name: user?.name || "N/A",
        email: user?.email || "N/A",
        user_id: user?.user_id || "N/A"
    };
  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {User.name}! 👋
          </h1>
          <p className="text-gray-600">User ID: {User.user_id}</p>
        </div>

        <div className="grid gap-6">
          <div className="p-6 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-2xl border-2 border-teal-200">
            <div className="flex items-center gap-3 mb-3">
              <BarChart3 className="w-6 h-6 text-teal-600" />
              <h3 className="text-xl font-bold text-gray-900">Authentication Success</h3>
            </div>
            <p className="text-gray-700">
              You're now logged in and can access all protected features. Your session is stored in Zustand and persisted across page reloads.
            </p>
          </div>

          <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border-2 border-blue-200">
            <h3 className="text-xl font-bold text-gray-900 mb-3">What's Next?</h3>
            <div className="space-y-2 text-gray-700">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                Upload your resume for AI-powered analysis
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                Compare your skills with job descriptions
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                Get personalized skill recommendations
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default Dashboard;