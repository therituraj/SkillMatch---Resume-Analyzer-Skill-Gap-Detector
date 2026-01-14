import "./LandingPage.css";
import { motion, type Variants } from 'framer-motion';
import { ArrowRight, UserSquare2 } from 'lucide-react';
import { Link } from "react-router-dom";
import ResumeCard from './ResumeCard';
import grid from "@/assets/grid-01.svg"
import resume from "@/assets/resume.png"
const HeroSection = () => {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants: Variants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  return (
    <section className="w-full relative px-6 pt-16 pb-24 bg-linear-to-r from-teal-200/20 to-cyan-200/20  lg:px-12 lg:pt-20 lg:pb-32">
      <img src={grid} alt="" className="absolute top-0 right-0 w-300 " />
      {/* <img src={resume} alt="" /> */}
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-8"
          >
            <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full">
              <motion.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-2 h-2 bg-teal-500 rounded-full"
              />
              <span className="text-teal-700 text-sm font-medium">AI-Powered Analysis</span>
            </motion.div>

            <motion.h1 variants={itemVariants} className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
              Bridge the Gap Between Your{' '}
              <span className="serif-font italic bg-linear-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Resume
              </span>{' '}
              and Dream Job
            </motion.h1>

            <motion.p variants={itemVariants} className="text-lg text-gray-600 leading-relaxed max-w-xl">
              Upload your resume, paste the job description, and let AI reveal exactly what skills you need to land your next role.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4">
              <Link to="/analyze_my_resume" className="inline-flex items-center px-8 py-5 bg-linear-to-r from-teal-600 to-cyan-600 text-white font-semibold rounded-full hover:shadow-lg hover:shadow-teal-500/25 transition-all group">
                <span>Analyze My Resume</span>
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/signup" className="inline-flex items-center px-8 py-5 bg-white text-gray-700 font-semibold rounded-full border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all">
                <UserSquare2 className="mr-2 w-5 h-5" />
                <span>Join Us</span>
              </Link>
            </motion.div>

            <motion.div variants={itemVariants} className="flex items-center gap-6 pt-4">
              <div className="flex -space-x-3">
                {['bg-gradient-to-br from-amber-400 to-orange-500',
                  'bg-gradient-to-br from-violet-400 to-purple-500',
                  'bg-gradient-to-br from-teal-400 to-cyan-500',
                  'bg-gradient-to-br from-rose-400 to-pink-500'].map((gradient, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 1 + i * 0.1 }}
                      className={`w-10 h-10 rounded-full ${gradient} border-2 border-white flex items-center justify-center text-white text-xs font-bold`}
                    >
                      {['JD', 'SK', 'MR', 'AL'][i]}
                    </motion.div>
                  ))}
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">2,400+ resumes analyzed</p>
                <p className="text-xs text-gray-500">Trusted by students worldwide</p>
              </div>
            </motion.div>
          </motion.div>

          <ResumeCard />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;