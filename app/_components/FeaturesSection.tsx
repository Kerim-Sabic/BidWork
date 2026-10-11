/**
 * Features Section Components
 */

import Link from 'next/link';
import { Button, Card } from '@/shared/ui';

interface FeatureCardProps {
  icon: string;
  title: string;
  description: string;
  href: string;
}

const FeatureIcon = ({ icon }: { icon: string }) => (
  <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-2xl flex items-center justify-center text-3xl shadow-lg group-hover:shadow-xl transition-shadow">
    {icon}
  </div>
);

const FeatureCard = ({ icon, title, description, href }: FeatureCardProps) => (
  <Card className="group hover:shadow-elevation-4 transition-all duration-300 hover:-translate-y-1">
    <div className="p-8 space-y-4">
      <FeatureIcon icon={icon} />
      <h3 className="text-title font-semibold text-neutral-900 group-hover:text-primary-600 transition-colors">
        {title}
      </h3>
      <p className="text-body-sm text-neutral-600 leading-relaxed">
        {description}
      </p>
      <Link href={href}>
        <Button variant="ghost" size="sm" className="group-hover:text-primary-600">
          Learn More →
        </Button>
      </Link>
    </div>
  </Card>
);

const FeaturesHeader = () => (
  <div className="text-center mb-16 animate-fade-in">
    <h2 className="text-display font-bold text-neutral-900 mb-4">
      How It Works
    </h2>
    <p className="text-body text-neutral-600 max-w-2xl mx-auto">
      Three simple steps to get your job done at the best price
    </p>
  </div>
);

const FEATURES_DATA = [
  {
    icon: '📝',
    title: '1. Post Your Job',
    description: 'Describe what you need done. Add photos, set your budget, and choose when you need it completed.',
    href: '/jobs/new',
  },
  {
    icon: '⚡',
    title: '2. Watch Bids Roll In',
    description: 'Verified workers compete in real-time, bidding down to win your job. Lower prices, better value.',
    href: '/auctions',
  },
  {
    icon: '✨',
    title: '3. Hire & Pay Securely',
    description: 'Choose your winner. Funds held in escrow. Released when you\'re satisfied with the work.',
    href: '/dashboard',
  },
];

const FeaturesGrid = () => (
  <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
    {FEATURES_DATA.map((feature, i) => (
      <FeatureCard key={i} {...feature} />
    ))}
  </div>
);

export const Features = () => (
  <section className="py-24">
    <div className="container mx-auto px-4">
      <FeaturesHeader />
      <FeaturesGrid />
    </div>
  </section>
);
