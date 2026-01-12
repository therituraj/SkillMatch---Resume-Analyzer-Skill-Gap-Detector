import "./LandingPage.css";
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const ResumeCard = () => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.8, delay: 0.3 }}
      className="relative"
    >
      <motion.div
        animate={{ y: [-10, 10, -10] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Card className="bg-white rounded-3xl shadow-lg p-6 lg:p-8 relative border-0">
          <CardContent className="p-0 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-teal-100 to-cyan-100 flex items-center justify-center">
                  <FileText className="w-7 h-7 text-teal-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">resume_john_doe.pdf</h3>
                  <p className="text-sm text-gray-500">Uploaded just now</p>
                </div>
              </div>
              <div className="px-3 py-1 bg-emerald-50 text-emerald-600 text-sm font-medium rounded-full">
                Analyzed ✓
              </div>
            </div>

            <div className="h-px bg-gray-100" />

            <div className="flex items-center gap-6">
              <div className="relative">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                  <motion.circle
                    cx="50" cy="50" r="40" fill="none" 
                    stroke="url(#scoreGradient)" 
                    strokeWidth="8" 
                    strokeLinecap="round" 
                    strokeDasharray="251.2"
                    initial={{ strokeDashoffset: 251.2 }}
                    animate={{ strokeDashoffset: 50 }}
                    transition={{ duration: 2, delay: 0.5, ease: "easeOut" }}
                  />
                  <defs>
                    <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#0d9488" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 1.5, type: "spring" }}
                    className="text-2xl font-bold text-gray-900"
                  >
                    8.2
                  </motion.span>
                </div>
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Matching Skills</span>
                    <span className="font-semibold text-teal-600">12/15</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: "80%" }}
                      transition={{ duration: 1.5, delay: 0.8 }}
                      className="h-full bg-linear-to-r from-teal-500 to-cyan-500 rounded-full"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Missing Skills</span>
                    <span className="font-semibold text-amber-600">3</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: "20%" }}
                      transition={{ duration: 1.5, delay: 1 }}
                      className="h-full bg-linear-to-r from-amber-400 to-orange-400 rounded-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="h-px bg-gray-100" />

            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-700">Top Matching Skills</p>
              <div className="flex flex-wrap gap-2">
                {['Python', 'React', 'Machine Learning'].map((skill, i) => (
                  <motion.span
                    key={skill}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 1.5 + i * 0.1 }}
                    className="px-3 py-1.5 bg-teal-50 text-teal-700 text-sm rounded-lg"
                  >
                    {skill}
                  </motion.span>
                ))}
                {['Docker', 'AWS', 'Computer Vision'].map((UnMatchedSkill, i) => (

                <motion.span
                  key={UnMatchedSkill}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 1.8 + i * 0.1 }}
                  className="px-3 py-1.5 bg-amber-50 text-amber-700 text-sm rounded-lg border border-amber-200 border-dashed"
                >
                  + {UnMatchedSkill}
                </motion.span>
                ))}

              </div>
            </div>
          </CardContent>

          <div className="absolute -top-4 -right-4 w-20 h-20 bg-linear-to-br from-cyan-400 to-teal-400 rounded-2xl opacity-20 blur-2xl" />
          <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-linear-to-br from-teal-400 to-emerald-400 rounded-2xl opacity-20 blur-2xl" />
        </Card>
      </motion.div>
    </motion.div>
  );
};


export default ResumeCard;