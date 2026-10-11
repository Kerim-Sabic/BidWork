/**
 * Job Posting Wizard
 * Multi-step form for creating job postings
 */

'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/Card';
import type { TradeCategory } from '@/core/value-objects/user';

type WizardStep = 'category' | 'details' | 'schedule' | 'budget' | 'review';

interface JobData {
  category: TradeCategory | null;
  title: string;
  description: string;
  urgency: 'flexible' | 'soon' | 'urgent' | 'emergency';
  scheduledDate: string;
  maxBudget: string;
}

const INITIAL_DATA: JobData = {
  category: null,
  title: '',
  description: '',
  urgency: 'soon',
  scheduledDate: '',
  maxBudget: '',
};

export const JobPostingWizard = () => {
  const [step, setStep] = useState<WizardStep>('category');
  const [data, setData] = useState<JobData>(INITIAL_DATA);

  const updateData = (updates: Partial<JobData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  };

  const nextStep = () => {
    const steps: WizardStep[] = ['category', 'details', 'schedule', 'budget', 'review'];
    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1] as WizardStep);
    }
  };

  const prevStep = () => {
    const steps: WizardStep[] = ['category', 'details', 'schedule', 'budget', 'review'];
    const currentIndex = steps.indexOf(step);
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1] as WizardStep);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Post a New Job</CardTitle>
        <ProgressBar step={step} />
      </CardHeader>

      <CardContent>
        {step === 'category' && <CategoryStep data={data} updateData={updateData} onNext={nextStep} />}
        {step === 'details' && <DetailsStep data={data} updateData={updateData} onNext={nextStep} onBack={prevStep} />}
        {step === 'schedule' && <ScheduleStep data={data} updateData={updateData} onNext={nextStep} onBack={prevStep} />}
        {step === 'budget' && <BudgetStep data={data} updateData={updateData} onNext={nextStep} onBack={prevStep} />}
        {step === 'review' && <ReviewStep data={data} onBack={prevStep} />}
      </CardContent>
    </Card>
  );
};

const ProgressBar = ({ step }: { step: WizardStep }) => {
  const steps: WizardStep[] = ['category', 'details', 'schedule', 'budget', 'review'];
  const currentIndex = steps.indexOf(step);
  const progress = ((currentIndex + 1) / steps.length) * 100;

  return (
    <div className="w-full bg-neutral-200 rounded-full h-2 mt-4">
      <div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
    </div>
  );
};

interface StepProps {
  data: JobData;
  updateData: (updates: Partial<JobData>) => void;
  onNext: () => void;
  onBack?: () => void;
}

const CategoryStep = ({ data, updateData, onNext }: Omit<StepProps, 'onBack'>) => {
  const categories: TradeCategory[] = ['plumbing', 'electrical', 'carpentry', 'painting'];

  return (
    <div className="space-y-4">
      <h3 className="text-title">What type of work do you need?</h3>
      <div className="grid grid-cols-2 gap-3">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => updateData({ category: cat })}
            className={`p-4 rounded-md border-2 transition-colors ${
              data.category === cat
                ? 'border-primary-500 bg-primary-50'
                : 'border-neutral-200 hover:border-neutral-300'
            }`}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>
      <Button onClick={onNext} disabled={!data.category} className="w-full">
        Continue
      </Button>
    </div>
  );
};

const DetailsStep = ({ data, updateData, onNext, onBack }: StepProps) => (
  <div className="space-y-4">
    <Input
      label="Job Title"
      value={data.title}
      onChange={(e) => updateData({ title: e.target.value })}
      placeholder="e.g., Fix leaking kitchen sink"
    />
    <div>
      <label className="block text-body-sm font-medium mb-1">Description</label>
      <textarea
        className="w-full p-3 border border-neutral-300 rounded-sm"
        rows={4}
        value={data.description}
        onChange={(e) => updateData({ description: e.target.value })}
        placeholder="Describe the work needed in detail..."
      />
    </div>
    <NavigationButtons onNext={onNext} {...(onBack && { onBack })} disabled={!data.title || !data.description} />
  </div>
);

const ScheduleStep = ({ data, updateData, onNext, onBack }: StepProps) => (
  <div className="space-y-4">
    <Input
      type="date"
      label="Preferred Date"
      value={data.scheduledDate}
      onChange={(e) => updateData({ scheduledDate: e.target.value })}
    />
    <NavigationButtons onNext={onNext} {...(onBack && { onBack })} disabled={!data.scheduledDate} />
  </div>
);

const BudgetStep = ({ data, updateData, onNext, onBack }: StepProps) => (
  <div className="space-y-4">
    <Input
      type="number"
      label="Maximum Budget ($)"
      value={data.maxBudget}
      onChange={(e) => updateData({ maxBudget: e.target.value })}
      placeholder="150"
    />
    <NavigationButtons onNext={onNext} {...(onBack && { onBack })} disabled={!data.maxBudget} />
  </div>
);

const ReviewStep = ({ data, onBack }: Omit<StepProps, 'onNext' | 'updateData'>) => (
  <div className="space-y-4">
    <h3 className="text-title">Review Your Job Posting</h3>
    <div className="space-y-2 text-body-sm">
      <p><strong>Category:</strong> {data.category}</p>
      <p><strong>Title:</strong> {data.title}</p>
      <p><strong>Description:</strong> {data.description}</p>
      <p><strong>Date:</strong> {data.scheduledDate}</p>
      <p><strong>Budget:</strong> ${data.maxBudget}</p>
    </div>
    <NavigationButtons onNext={() => {}} {...(onBack && { onBack })} nextLabel="Post Job" />
  </div>
);

const NavigationButtons = ({
  onNext,
  onBack,
  disabled = false,
  nextLabel = 'Continue',
}: {
  onNext: () => void;
  onBack?: () => void;
  disabled?: boolean;
  nextLabel?: string;
}) => (
  <div className="flex gap-2">
    {onBack && (
      <Button onClick={onBack} variant="secondary" className="flex-1">
        Back
      </Button>
    )}
    <Button onClick={onNext} disabled={disabled} className="flex-1">
      {nextLabel}
    </Button>
  </div>
);
