/**
 * Worker Entity - Extends User
 * Maximum file length: 200 lines
 */

import type { Money, Duration } from '../value-objects/common';
import type { User } from './User';
import type {
  TradeCategory,
  WorkerTier,
  PerformanceMetrics,
} from '../value-objects/user';
import { calculateWorkerTier } from '../value-objects/user';

// ============================================================================
// Worker Entity Interface
// ============================================================================

export interface ProfessionalProfile {
  readonly trades: readonly TradeCategory[];
  readonly yearsExperience: number;
  readonly certificationsVerified: boolean;
  readonly toolsOwned: readonly string[];
}

export interface WorkerEarnings {
  readonly totalEarned: Money;
  readonly currentBalance: Money;
  readonly platformFeeRate: number;
}

export interface Worker extends User {
  readonly role: 'worker';
  readonly professionalProfile: ProfessionalProfile;
  readonly performanceMetrics: PerformanceMetrics;
  readonly tier: WorkerTier;
  readonly earnings: WorkerEarnings;
}

// ============================================================================
// Worker Factory
// ============================================================================

export const createWorker = (params: {
  user: User;
  trades: readonly TradeCategory[];
  yearsExperience: number;
  toolsOwned: readonly string[];
}): Worker => {
  if (params.user.role !== 'worker') {
    throw new Error('User must have worker role');
  }

  const initialMetrics: PerformanceMetrics = {
    totalJobsCompleted: 0,
    averageRating: 0,
    responseTimeAvg: 0 as Duration,
    completionRate: 0,
    repeatCustomerRate: 0,
  };

  const tier = calculateWorkerTier(0, 0);

  const earnings: WorkerEarnings = {
    totalEarned: 0 as Money,
    currentBalance: 0 as Money,
    platformFeeRate: tier.feeRate,
  };

  return {
    ...params.user,
    role: 'worker',
    professionalProfile: {
      trades: params.trades,
      yearsExperience: params.yearsExperience,
      certificationsVerified: false,
      toolsOwned: params.toolsOwned,
    },
    performanceMetrics: initialMetrics,
    tier,
    earnings,
  };
};

// ============================================================================
// Worker Mutations
// ============================================================================

export const updatePerformanceMetrics = (
  worker: Worker,
  metrics: PerformanceMetrics
): Worker => {
  const newTier = calculateWorkerTier(
    metrics.totalJobsCompleted,
    metrics.averageRating
  );

  return {
    ...worker,
    performanceMetrics: metrics,
    tier: newTier,
    earnings: {
      ...worker.earnings,
      platformFeeRate: newTier.feeRate,
    },
  };
};

export const addCompletedJob = (
  worker: Worker,
  rating: number,
  responseTime: Duration
): Worker => {
  const totalJobs = worker.performanceMetrics.totalJobsCompleted;
  const currentAvg = worker.performanceMetrics.averageRating;

  const newAvgRating = totalJobs === 0
    ? rating
    : (currentAvg * totalJobs + rating) / (totalJobs + 1);

  const newAvgResponseTime = totalJobs === 0
    ? responseTime
    : ((worker.performanceMetrics.responseTimeAvg * totalJobs + responseTime) /
       (totalJobs + 1)) as Duration;

  const updatedMetrics: PerformanceMetrics = {
    ...worker.performanceMetrics,
    totalJobsCompleted: totalJobs + 1,
    averageRating: newAvgRating,
    responseTimeAvg: newAvgResponseTime,
  };

  return updatePerformanceMetrics(worker, updatedMetrics);
};

export const addEarnings = (worker: Worker, amount: Money): Worker => {
  return {
    ...worker,
    earnings: {
      ...worker.earnings,
      totalEarned: (worker.earnings.totalEarned + amount) as Money,
      currentBalance: (worker.earnings.currentBalance + amount) as Money,
    },
  };
};

export const withdrawBalance = (worker: Worker, amount: Money): Worker => {
  if (amount > worker.earnings.currentBalance) {
    throw new Error('Insufficient balance');
  }

  return {
    ...worker,
    earnings: {
      ...worker.earnings,
      currentBalance: (worker.earnings.currentBalance - amount) as Money,
    },
  };
};

export const updateCompletionRate = (
  worker: Worker,
  completionRate: number
): Worker => {
  const updatedMetrics: PerformanceMetrics = {
    ...worker.performanceMetrics,
    completionRate,
  };

  return updatePerformanceMetrics(worker, updatedMetrics);
};

export const updateRepeatCustomerRate = (
  worker: Worker,
  repeatRate: number
): Worker => {
  const updatedMetrics: PerformanceMetrics = {
    ...worker.performanceMetrics,
    repeatCustomerRate: repeatRate,
  };

  return updatePerformanceMetrics(worker, updatedMetrics);
};

export const verifyCertifications = (worker: Worker): Worker => {
  return {
    ...worker,
    professionalProfile: {
      ...worker.professionalProfile,
      certificationsVerified: true,
    },
  };
};

export const addTrade = (worker: Worker, trade: TradeCategory): Worker => {
  if (worker.professionalProfile.trades.includes(trade)) {
    return worker;
  }

  return {
    ...worker,
    professionalProfile: {
      ...worker.professionalProfile,
      trades: [...worker.professionalProfile.trades, trade],
    },
  };
};

// ============================================================================
// Worker Queries
// ============================================================================

export const canWorkerBidOnJob = (
  worker: Worker,
  requiredTrades: readonly TradeCategory[]
): boolean => {
  return requiredTrades.some((trade) =>
    worker.professionalProfile.trades.includes(trade)
  );
};

export const meetsWorkerFilter = (
  worker: Worker,
  filter: {
    minimumRating: number;
    minimumJobsCompleted: number;
    minimumYearsExperience: number;
    requiredCertifications?: readonly string[];
  }
): boolean => {
  if (worker.performanceMetrics.averageRating < filter.minimumRating) {
    return false;
  }

  if (worker.performanceMetrics.totalJobsCompleted < filter.minimumJobsCompleted) {
    return false;
  }

  if (worker.professionalProfile.yearsExperience < filter.minimumYearsExperience) {
    return false;
  }

  if (filter.requiredCertifications && !worker.professionalProfile.certificationsVerified) {
    return false;
  }

  return true;
};
