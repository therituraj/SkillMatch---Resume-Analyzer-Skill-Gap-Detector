import { motion } from "framer-motion";
import { 
  BarChart3,
} from "lucide-react";
import DashboardLayout from "./Dashboard_Layout";
import { useAuthStore } from "@/store/useAuthStore";
import TableView from "../MyAnalysis/TableView";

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
        <div className="animate-fade-in mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-full mb-6 border border-teal-200/50">
            <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
            <span className="text-teal-700 text-sm font-medium">Dashboard</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4 leading-tight">
            Hello <span className="serif-font italic bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600 bg-clip-text text-transparent"> {User.name}!</span> 👋
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl leading-relaxed">
            Track your resume optimization progress and view detailed analysis reports
          </p>
        </div>

        {/* <div className="bg-white rounded-3xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {User.name}! 👋
          </h1>
          <p className="text-gray-600">User ID: {User.user_id}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-3xl shadow-xl p-6 flex items-center space-x-4">
            <div className="p-4 bg-blue-100 rounded-full">
              <BarChart3 className="text-blue-600" size={32} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Analytics</h2>
              <p className="text-gray-600">View detailed analytics of your data.</p>
            </div>
          </div>
        </div> */}
        <TableView/>

      </motion.div>
    </DashboardLayout>
  );
};

export default Dashboard;