/**
 * Hero Section Components
 */

import Link from 'next/link';
import { Button } from '@/shared/ui';

const CheckIcon = () => (
  <svg className="w-5 h-5 text-success-500" fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
  </svg>
);

const TrustBadges = () => (
  <div className="pt-8 flex items-center justify-center gap-8 text-body-sm text-neutral-500">
    <div className="flex items-center gap-2">
      <CheckIcon />
      <span>Verified Professionals</span>
    </div>
    <div className="flex items-center gap-2">
      <CheckIcon />
      <span>Secure Escrow</span>
    </div>
    <div className="flex items-center gap-2">
      <CheckIcon />
      <span>Instant Matching</span>
    </div>
  </div>
);

const HeroButtons = () => (
  <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
    <Link href="/jobs/new">
      <Button size="lg" className="px-8 shadow-lg shadow-primary-500/25">
        Post a Job
      </Button>
    </Link>
    <Link href="/auctions">
      <Button size="lg" variant="outline" className="px-8">
        Browse Auctions
      </Button>
    </Link>
  </div>
);

const HeroBadge = () => (
  <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 rounded-full border border-primary-200">
    <span className="w-2 h-2 bg-primary-500 rounded-full animate-pulse" />
    <span className="text-caption font-medium text-primary-700">Real-Time Reverse Auctions</span>
  </div>
);

const HeroTitle = () => (
  <h1 className="text-6xl md:text-7xl font-bold text-neutral-900 leading-tight">
    Get the Best Price
    <br />
    <span className="bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
      Let Workers Compete
    </span>
  </h1>
);

const HeroDescription = () => (
  <p className="text-xl text-neutral-600 max-w-2xl mx-auto leading-relaxed">
    Post your job and watch verified professionals bid down in real-time.
    Pay less, get quality work. It&apos;s that simple.
  </p>
);

const HeroContent = () => (
  <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in">
    <HeroBadge />
    <HeroTitle />
    <HeroDescription />
    <HeroButtons />
    <TrustBadges />
  </div>
);

export const Hero = () => (
  <section className="relative overflow-hidden">
    <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-secondary-500/10 pointer-events-none" />
    <div className="container mx-auto px-4 py-24 relative">
      <HeroContent />
    </div>
  </section>
);
