import { motion } from "framer-motion";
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
        <TableView/>

      </motion.div>
    </DashboardLayout>
  );
};

export default Dashboard;