/**
 * Home Page - Apple-Tier Design
 * Beautiful landing page with premium aesthetics
 */

import { Hero } from './_components/HeroSection';
import { Stats } from './_components/StatsSection';
import { Features } from './_components/FeaturesSection';
import { CTA, Footer } from './_components/CTASection';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-neutral-50 via-primary-50/20 to-neutral-50">
      <Hero />
      <Stats />
      <Features />
      <CTA />
      <Footer />
    </main>
  );
}
