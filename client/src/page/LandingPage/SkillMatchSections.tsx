import { motion } from 'framer-motion';
import { Target, Sparkles, BarChart3, CheckCircle, Zap } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const SkillMatchSections = () => {

  return (
    <div className="w-full bg-gradient-to-b from-white via-teal-50/20 to-white">

      <section className="w-full px-6 py-24 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-48 items-center">

            <motion.div 
              className="order-2 lg:order-1"
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-teal-200/30 to-cyan-200/30 rounded-3xl blur-3xl transform scale-105"></div>
                
                <div className="relative rounded-3xl overflow-hidden shadow-2xl">
                  <div className="relative h-[500px] bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
                    <img 
                      src="https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&q=80" 
                      alt="AI Analysis"
                      className="w-full h-full object-cover grayscale opacity-60"
                    />
                    
                  </div>
                </div>

                {/* Stats overlay cards */}
                <motion.div 
                  className="absolute -bottom-6 -right-6 bg-white rounded-2xl p-4 shadow-xl border border-gray-100"
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-white" strokeWidth={2} />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-gray-900">10K+</div>
                      <div className="text-sm text-gray-600">Resumes Analyzed</div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>

            <motion.div 
              className="order-1 lg:order-2"
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full mb-6">
                <Zap className="w-4 h-4 text-teal-600" strokeWidth={2} />
                <p className="text-teal-600 font-semibold text-sm uppercase tracking-wider">AI-Powered Analysis</p>
              </div>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                Smart{" "}   
                 <span className="serif-font italic bg-linear-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Resume
              </span>{' '}Analysis
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-8">
                Our advanced AI match keywords & understands the context, experience levels, and industry nuances of your skills. Get accurate insights that truly reflect your capabilities against job requirements.
              </p>
              
              <div className="space-y-4">
                {[
                  { icon: Target, title: "Contextual Understanding", desc: "Recognizes related skills and experience equivalents" },
                  { icon: CheckCircle, title: "Real-time Results", desc: "Instant feedback on your resume's compatibility" }
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    className="flex items-start gap-4 p-4 bg-white rounded-xl border border-gray-100 hover:shadow-md transition-shadow"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-100 to-cyan-100 flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-6 h-6 text-teal-600" strokeWidth={2} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-1">{item.title}</h4>
                      <p className="text-gray-600 text-sm">{item.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

            </motion.div>
          </div>
        </div>
      </section>

      <section className="w-full px-4 py-24 lg:px-12 bg-gradient-to-b from-white to-teal-50/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-48 items-center">
            
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-50 rounded-full mb-6">
                <BarChart3 className="w-4 h-4 text-cyan-600" strokeWidth={2} />
                <p className="text-cyan-600 font-semibold text-sm uppercase tracking-wider">Gap Analysis</p>
              </div>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                Identify What's{" "}
                <span className="serif-font italic bg-linear-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Missing
              </span>{' '}
                & How to Fill It
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-8">
                Don't just see what you're missing—get actionable recommendations on how to bridge skill gaps with specific courses, certifications, and resources. Transform weaknesses into opportunities for growth.
              </p>
              

              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-teal-600">150+</div>
                  <div className="text-xs text-gray-600">Skills Tracked</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-cyan-600">24/7</div>
                  <div className="text-xs text-gray-600">Available</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-teal-600">100%</div>
                  <div className="text-xs text-gray-600">Free</div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-200/30 to-teal-200/30 rounded-3xl blur-3xl transform scale-105"></div>
                
                <div className="relative rounded-3xl overflow-hidden shadow-2xl">
                  
                  <div className="relative h-[500px] bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
                    <img 
                      src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80" 
                      alt="Skill Gap Analysis"
                      className="w-full h-full object-cover grayscale opacity-60"
                    />
                    
                  </div>
                </div>

                <motion.div 
                  className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-4 shadow-xl border border-gray-100"
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-teal-500 rounded-xl flex items-center justify-center">
                      <Target className="w-6 h-6 text-white" strokeWidth={2} />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-gray-900">87%</div>
                      <div className="text-sm text-gray-600">Avg Match Score</div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default SkillMatchSections;