import "./LandingPage.css";
import { motion } from 'framer-motion';
import { Upload, Search, CheckCircle, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';


const FeaturesSection = () => {
  const features = [
    {
      icon: Upload,
      title: 'Easy Upload',
      description: 'Drop your PDF or paste text directly. We handle all common formats seamlessly.',
      gradient: 'from-teal-500 to-cyan-500'
    },
    {
      icon: Search,
      title: 'Skill Extraction',
      description: 'AI identifies technical & soft skills from both your resume and job descriptions.',
      gradient: 'from-violet-500 to-purple-500'
    },
    {
      icon: CheckCircle,
      title: 'Gap Analysis',
      description: 'See exactly which skills match and which ones you need to develop or highlight.',
      gradient: 'from-amber-500 to-orange-500'
    },
    {
      icon: Star,
      title: 'Resume Score',
      description: 'Get a score out of 10 with specific suggestions to improve your resume.',
      gradient: 'from-rose-500 to-pink-500'
    }
  ];

  return (
    <section id="features" className="w-full px-6 py-24 lg:px-12 bg-white">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
            
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full mb-4">
                <p className="text-teal-600 font-semibold text-sm uppercase tracking-wider">Features</p>
            </div>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Everything You Need to Stand Out
          </h2>
          <p className="text-gray-600 text-lg">
            Powered by advanced NLP to give you actionable insights, not just generic advice.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -4 }}
            >
              <Card className="bg-white rounded-2xl p-6 border border-gray-100 h-full hover:shadow-lg transition-shadow duration-300">
                <CardContent className="p-0">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-5`}>
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};


export default FeaturesSection;