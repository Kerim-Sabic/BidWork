/**
 * Create Job Page
 * Beautiful job posting wizard
 */

'use client';

import { JobPostingWizard } from '@/features/jobs/components/JobPostingWizard';

const PageHeader = () => (
  <div className="text-center mb-8 animate-fade-in">
    <h1 className="text-display-lg font-bold text-neutral-900 mb-3">
      Post Your Job
    </h1>
    <p className="text-body text-neutral-600">
      Get competitive bids from verified professionals in minutes
    </p>
  </div>
);

const WizardContainer = () => (
  <div className="animate-slide-up">
    <JobPostingWizard />
  </div>
);

export default function NewJobPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-neutral-50 via-primary-50/20 to-neutral-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto">
          <PageHeader />
          <WizardContainer />
        </div>
      </div>
    </main>
  );
}
