import "./LandingPage.css";
import Navigation from "./Navigation";
import HeroSection from "./HeroSection";
import FeaturesSection from "./FeatureSection";
import HowItWorksSection from "./HowItWorks";
import CTASection from "./CTA";
import Footer from "./Footer";

const LandingPage = () => {
  return (
    <div className="w-full h-full overflow-auto bg-gradient-to-b from-white via-gray-50 to-white">
      <Navigation />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <CTASection />
      <Footer />
    </div>
  );
};

export default LandingPage;