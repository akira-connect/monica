import { NavBar } from '@/components/landing/nav-bar';
import { HeroSection } from '@/components/landing/hero-section';
import { StatsSection } from '@/components/landing/stats-section';
import { TransformationSection } from '@/components/landing/transformation-section';
import { HowItWorksSection } from '@/components/landing/how-it-works-section';
import { FeaturesSection } from '@/components/landing/features-section';
import { ComparisonSection } from '@/components/landing/comparison-section';
import { InferenceSection } from '@/components/landing/inference-section';
import {
  TechStackSection,
  PricingSection,
  CTASection,
  FooterSection,
} from '@/components/landing/tech-cta-footer';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <NavBar />
      <HeroSection />
      <StatsSection />
      <TransformationSection />
      <HowItWorksSection />
      <FeaturesSection />
      <ComparisonSection />
      <TechStackSection />
      <InferenceSection />
      <PricingSection />
      <CTASection />
      <FooterSection />
    </div>
  );
}
