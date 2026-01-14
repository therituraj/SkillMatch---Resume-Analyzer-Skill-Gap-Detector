import "./LandingPage.css";
import {  FileText } from 'lucide-react';
import { Link } from "react-router-dom";
const Footer = () => {
  return (
    <footer className="w-full px-6 py-12 lg:px-12 border-t border-gray-200 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          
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
          <p className="text-gray-500 text-sm text-center">Made by ❤️ Team LearnsWay. <br/>© {new Date().getFullYear()} KEC Katihar</p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Privacy</a>
            <a href="#" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Terms</a>
            <a href="#" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Contact</a>
          </div>
        </div>
      </div>
    </footer>
  );
};


export default Footer;