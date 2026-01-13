import "./LandingPage.css";
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { Link } from "react-router-dom";

const Navigation = () => {
  return (
    <motion.nav 
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="w-full px-6 py-5 lg:px-12"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-linear-to-br from-teal-600 to-cyan-600 flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-semibold text-gray-900">
            <span className="serif-font bold italic">
              Skill
            </span>{""}
            <span className="bg-linear-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Match</span>
            
            </span>
        </Link>
        <div className="hidden md:flex items-center gap-8">
          <a href="/#features" className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium">Features</a>
          <a href="/#how-it-works" className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium">How It Works</a>
          <a href="/#demo" className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium">Try Demo</a>
        </div>
        <Link to="/signup" className="px-8 py-4.5 bg-teal-600 text-white text-sm font-medium rounded-full hover:bg-teal-800 transition-all">
          Get Started
        </Link>
      </div>
    </motion.nav>
  );
};


export default Navigation;