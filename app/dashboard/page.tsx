/**
 * Worker Dashboard
 * Beautiful dashboard with metrics and available jobs
 */

'use client';

import { Card, CardContent, Button } from '@/shared/ui';

interface StatsCardProps {
  icon: string;
  label: string;
  value: string;
  trend?: string | null;
}

const StatsCard = ({ icon, label, value, trend }: StatsCardProps) => (
  <Card className="hover:shadow-elevation-3 transition-shadow">
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-caption text-neutral-500 mb-1">{label}</p>
          <p className="text-display font-bold text-neutral-900">{value}</p>
          {(trend !== null && trend !== undefined && trend !== '') && (
            <p className="text-caption text-success-600 mt-2 font-medium">↑ {trend}</p>
          )}
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
    </CardContent>
  </Card>
);

interface JobData {
  title: string;
  budget: number;
  distance: string;
  posted: string;
}

const JobInfo = ({ job }: { job: JobData }) => (
  <div className="flex-1">
    <h3 className="text-title-sm font-semibold text-neutral-900 group-hover:text-primary-600 transition-colors">
      {job.title}
    </h3>
    <p className="text-caption text-neutral-500 mt-1">
      {job.distance} away • Posted {job.posted}
    </p>
  </div>
);

const JobBudget = ({ budget }: { budget: number }) => (
  <div className="text-right">
    <p className="text-caption text-neutral-500">Max Budget</p>
    <p className="text-title font-mono font-bold text-primary-600">${budget}</p>
  </div>
);

const JobCard = ({ job }: { job: JobData }) => (
  <Card className="hover:shadow-elevation-3 transition-all group">
    <CardContent className="p-6">
      <div className="flex items-start justify-between mb-4">
        <JobInfo job={job} />
        <JobBudget budget={job.budget} />
      </div>
      <Button variant="primary" className="w-full">
        Place Bid
      </Button>
    </CardContent>
  </Card>
);

const MOCK_JOBS: JobData[] = [
  { title: 'Fix Leaking Bathroom Faucet', budget: 150, distance: '2.3 km', posted: '15 min ago' },
  { title: 'Install New Light Fixtures', budget: 200, distance: '4.1 km', posted: '1 hour ago' },
  { title: 'Repair Drywall Damage', budget: 180, distance: '1.8 km', posted: '2 hours ago' },
];

const TIER_PROGRESS = 34;
const DELAY_MS = 100;

const DashboardHeader = () => (
  <div className="mb-12 animate-fade-in">
    <h1 className="text-display-lg font-bold text-neutral-900 mb-2">
      Welcome back, Worker #4821
    </h1>
    <p className="text-body text-neutral-600">
      Here&apos;s your performance overview and available jobs
    </p>
  </div>
);

const StatsGrid = () => (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12 animate-slide-up">
    <StatsCard icon="💰" label="Total Earned" value="$12,450" trend="+12% this month" />
    <StatsCard icon="⭐" label="Average Rating" value="4.8" />
    <StatsCard icon="✅" label="Jobs Completed" value="127" trend="+8 this week" />
    <StatsCard icon="🥇" label="Current Tier" value="Gold" />
  </div>
);

const JobsHeader = () => (
  <div className="mb-8">
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-title font-semibold text-neutral-900">
        Available Jobs Nearby
      </h2>
      <div className="flex gap-2">
        <Button variant="outline" size="sm">Filter</Button>
        <Button variant="outline" size="sm">Sort</Button>
      </div>
    </div>
  </div>
);

const JobsList = () => (
  <div className="grid gap-6 animate-slide-up" style={{ animationDelay: `${DELAY_MS}ms` }}>
    {MOCK_JOBS.map((job, index) => (
      <JobCard key={index} job={job} />
    ))}
  </div>
);

const TierUpgrade = () => (
  <div className="mt-12 text-center">
    <Card className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
      <CardContent className="p-8">
        <h3 className="text-title font-semibold mb-2">
          🎯 Upgrade to Platinum Tier
        </h3>
        <p className="text-body-sm opacity-90 mb-4">
          Complete 373 more jobs to unlock 7% platform fees and premium features
        </p>
        <div className="bg-white/20 rounded-full h-2 max-w-md mx-auto">
          <div className="bg-white h-2 rounded-full" style={{ width: `${TIER_PROGRESS}%` }} />
        </div>
      </CardContent>
    </Card>
  </div>
);

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-neutral-50 via-primary-50/20 to-neutral-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader />
          <StatsGrid />
          <JobsHeader />
          <JobsList />
          <TierUpgrade />
        </div>
      </div>
    </main>
  );
}
