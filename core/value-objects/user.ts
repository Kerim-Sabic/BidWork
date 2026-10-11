/**
 * User Domain Value Objects
 * Maximum file length: 200 lines
 */

import type { Duration, Money } from './common';

// ============================================================================
// User Role
// ============================================================================

export type UserRole = 'customer' | 'worker';

export const isValidUserRole = (role: string): role is UserRole => {
  return role === 'customer' || role === 'worker';
};

// ============================================================================
// Verification Status
// ============================================================================

export type VerificationStatus =
  | 'unverified'
  | 'phone_verified'
  | 'identity_verified'
  | 'professional_verified';

export const VERIFICATION_STATUS_HIERARCHY: Record<VerificationStatus, number> = {
  unverified: 0,
  phone_verified: 1,
  identity_verified: 2,
  professional_verified: 3,
};

export const isVerificationStatusHigher = (
  status: VerificationStatus,
  target: VerificationStatus
): boolean => {
  return VERIFICATION_STATUS_HIERARCHY[status] >= VERIFICATION_STATUS_HIERARCHY[target];
};

// ============================================================================
// Trust Score Value Object
// ============================================================================

export interface TrustScore {
  readonly cancellationCount: number;
  readonly completedTransactions: number;
  readonly accountAge: Duration;
  readonly isActive: boolean;
}

const MAX_CANCELLATIONS = 3;

export const createTrustScore = (
  cancellationCount: number,
  completedTransactions: number,
  accountAge: Duration
): TrustScore => {
  if (cancellationCount < 0) {
    throw new Error('Cancellation count cannot be negative');
  }
  if (completedTransactions < 0) {
    throw new Error('Completed transactions cannot be negative');
  }

  const isActive = cancellationCount < MAX_CANCELLATIONS;

  return {
    cancellationCount,
    completedTransactions,
    accountAge,
    isActive,
  };
};

export const isTrustScoreBanned = (trustScore: TrustScore): boolean => {
  return !trustScore.isActive;
};

export const canCancelWithoutPenalty = (
  _trustScore: TrustScore,
  reason: string
): boolean => {
  const validReasons = [
    'customer_requested_cancellation',
    'documented_emergency',
    'job_description_materially_different',
    'safety_concern_verified',
  ];
  return validReasons.includes(reason);
};

// ============================================================================
// Worker Tier System
// ============================================================================

export type WorkerTierLevel = 'bronze' | 'silver' | 'gold' | 'platinum' | 'elite';

export interface WorkerTier {
  readonly level: WorkerTierLevel;
  readonly feeRate: number;
  readonly jobsRequired: number;
}

export const WORKER_TIERS: Record<WorkerTierLevel, WorkerTier> = {
  bronze: { level: 'bronze', feeRate: 0.15, jobsRequired: 0 },
  silver: { level: 'silver', feeRate: 0.12, jobsRequired: 50 },
  gold: { level: 'gold', feeRate: 0.10, jobsRequired: 150 },
  platinum: { level: 'platinum', feeRate: 0.07, jobsRequired: 500 },
  elite: { level: 'elite', feeRate: 0.05, jobsRequired: 1000 },
};

const TIER_ORDER: WorkerTierLevel[] = ['bronze', 'silver', 'gold', 'platinum', 'elite'];
const MIN_RATING_FOR_TIER: Record<WorkerTierLevel, number> = {
  bronze: 0,
  silver: 4.0,
  gold: 4.3,
  platinum: 4.5,
  elite: 4.7,
};

export const calculateWorkerTier = (
  completedJobs: number,
  averageRating: number
): WorkerTier => {
  let qualifiedTier: WorkerTierLevel = 'bronze';

  for (const tier of TIER_ORDER) {
    const tierConfig = WORKER_TIERS[tier];
    const minRating = MIN_RATING_FOR_TIER[tier];

    if (completedJobs >= tierConfig.jobsRequired && averageRating >= minRating) {
      qualifiedTier = tier;
    } else {
      break;
    }
  }

  return WORKER_TIERS[qualifiedTier];
};

export const calculatePlatformFee = (amount: Money, tier: WorkerTier): Money => {
  const feeAmount = Math.round(amount * tier.feeRate);
  return feeAmount as Money;
};

export const calculateWorkerPayout = (amount: Money, tier: WorkerTier): Money => {
  const fee = calculatePlatformFee(amount, tier);
  const payout = amount - fee;
  return payout as Money;
};

// ============================================================================
// Trade Categories
// ============================================================================

export type TradeCategory =
  | 'plumbing'
  | 'electrical'
  | 'carpentry'
  | 'painting'
  | 'hvac'
  | 'roofing'
  | 'landscaping'
  | 'general_handyman'
  | 'cleaning'
  | 'moving';

export const TRADE_CATEGORY_LABELS: Record<TradeCategory, string> = {
  plumbing: 'Plumbing',
  electrical: 'Electrical',
  carpentry: 'Carpentry',
  painting: 'Painting',
  hvac: 'HVAC',
  roofing: 'Roofing',
  landscaping: 'Landscaping',
  general_handyman: 'General Handyman',
  cleaning: 'Cleaning',
  moving: 'Moving',
};

export const isValidTradeCategory = (value: string): value is TradeCategory => {
  return Object.keys(TRADE_CATEGORY_LABELS).includes(value);
};

// ============================================================================
// Worker Performance Metrics
// ============================================================================

export interface PerformanceMetrics {
  readonly totalJobsCompleted: number;
  readonly averageRating: number;
  readonly responseTimeAvg: Duration;
  readonly completionRate: number;
  readonly repeatCustomerRate: number;
}

const MIN_RATING = 1.0;
const MAX_RATING = 5.0;
const MAX_COMPLETION_RATE = 1.0;
const MAX_REPEAT_RATE = 1.0;

export const createPerformanceMetrics = (
  totalJobs: number,
  avgRating: number,
  responseTime: Duration,
  completionRate: number,
  repeatRate: number
): PerformanceMetrics => {
  if (totalJobs < 0) {
    throw new Error('Total jobs cannot be negative');
  }
  if (avgRating < MIN_RATING || avgRating > MAX_RATING) {
    throw new Error(`Average rating must be between ${MIN_RATING} and ${MAX_RATING}`);
  }
  if (completionRate < 0 || completionRate > MAX_COMPLETION_RATE) {
    throw new Error('Completion rate must be between 0 and 1');
  }
  if (repeatRate < 0 || repeatRate > MAX_REPEAT_RATE) {
    throw new Error('Repeat customer rate must be between 0 and 1');
  }

  return {
    totalJobsCompleted: totalJobs,
    averageRating: avgRating,
    responseTimeAvg: responseTime,
    completionRate,
    repeatCustomerRate: repeatRate,
  };
};
