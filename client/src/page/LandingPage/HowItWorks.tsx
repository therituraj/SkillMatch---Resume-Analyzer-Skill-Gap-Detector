import "./LandingPage.css";
import { motion } from 'framer-motion';
import { CheckCircle, ArrowRight, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';


const HowItWorksSection = () => {
  const steps = [
    {
      number: 1,
      title: 'Upload Your Resume',
      description: 'Drag and drop your PDF resume or paste the text content directly into the analyzer.',
      icon: FileText,
      bgColor: 'from-gray-50 to-gray-100',
      iconColor: '#9ca3af'
    },
    {
      number: 2,
      title: 'Add Job Description',
      description: 'Paste the job posting you\'re targeting. Our AI extracts all required and preferred skills.',
      icon: FileText,
      bgColor: 'from-gray-50 to-gray-100',
      iconColor: '#9ca3af'
    },
    {
      number: 3,
      title: 'Get Insights',
      description: 'Receive your score, skill gap analysis, and tailored improvement suggestions instantly.',
      icon: CheckCircle,
      bgColor: 'from-teal-50 to-cyan-50',
      iconColor: '#0d9488'
    }
  ];

  return (
    <section id="how-it-works" className="w-full px-6 py-24 lg:px-12 bg-gradient-to-b from-white to-gray-50">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full mb-4">
                <p className="text-teal-600 font-semibold text-sm uppercase tracking-wider">How It Works</p>
            </div>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Three Simple Steps to Success
          </h2>
          <p className="text-gray-600 text-lg">From upload to insights in under 30 seconds.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.2 }}
              className="relative"
            >
              <Card className="bg-white rounded-2xl p-8 border border-gray-100 relative z-10 h-full hover:shadow-lg transition-shadow duration-300">
                <CardContent className="p-0">
                  <motion.div
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.2 + 0.3, type: "spring" }}
                    className="w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold mb-6"
                  >
                    {step.number}
                  </motion.div>
                  <div className={`w-full h-32 bg-gradient-to-br ${step.bgColor} rounded-xl mb-6 flex items-center justify-center`}>
                    <step.icon className="w-12 h-12" style={{ color: step.iconColor }} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{step.description}</p>
                </CardContent>
              </Card>
              {index < 2 && (
                <div className="hidden md:block absolute top-1/2 -right-4 w-8 text-gray-300 z-20">
                  <ArrowRight className="w-8 h-8" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};


export default HowItWorksSection;