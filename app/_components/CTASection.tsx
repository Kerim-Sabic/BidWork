/**
 * CTA Section Components
 */

import Link from 'next/link';
import { Button } from '@/shared/ui';

const CTAButtons = () => (
  <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
    <Link href="/jobs/new">
      <Button size="lg" className="bg-white text-primary-600 hover:bg-neutral-100 px-8 shadow-xl">
        Get Started Free
      </Button>
    </Link>
    <Link href="/auctions">
      <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 px-8">
        See Live Auctions
      </Button>
    </Link>
  </div>
);

export const CTA = () => (
  <section className="py-24 bg-gradient-to-br from-primary-600 to-secondary-600 text-white">
    <div className="container mx-auto px-4 text-center">
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
        <h2 className="text-display-lg font-bold">
          Ready to Save on Your Next Project?
        </h2>
        <p className="text-xl opacity-90 leading-relaxed">
          Join thousands of homeowners getting quality work at competitive prices
        </p>
        <CTAButtons />
      </div>
    </div>
  </section>
);

export const Footer = () => (
  <footer className="py-12 border-t border-neutral-200 bg-white/50">
    <div className="container mx-auto px-4">
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-2 text-caption text-neutral-500">
          <span>Built with</span>
          <span className="text-error-500">♥</span>
          <span>using Clean Architecture</span>
        </div>
        <p className="text-caption text-neutral-400">
          Production-grade • Real-time WebSockets • Stripe Payments • TypeScript Strict Mode
        </p>
      </div>
    </div>
  </footer>
);
