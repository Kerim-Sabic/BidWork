/**
 * Auction Domain Value Objects
 * Maximum file length: 200 lines
 */

import type { Timestamp, Duration, Money } from './common';

// ============================================================================
// Job Status
// ============================================================================

export type JobStatus =
  | 'draft'
  | 'auction_scheduled'
  | 'auction_live'
  | 'auction_ended'
  | 'contract_pending'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export const isJobActive = (status: JobStatus): boolean => {
  const activeStatuses: JobStatus[] = [
    'auction_scheduled',
    'auction_live',
    'auction_ended',
    'contract_pending',
    'in_progress',
  ];
  return activeStatuses.includes(status);
};

// ============================================================================
// Job Urgency
// ============================================================================

export type JobUrgency = 'flexible' | 'soon' | 'urgent' | 'emergency';

export const URGENCY_PRIORITY: Record<JobUrgency, number> = {
  flexible: 0,
  soon: 1,
  urgent: 2,
  emergency: 3,
};

export const compareUrgency = (a: JobUrgency, b: JobUrgency): number => {
  return URGENCY_PRIORITY[a] - URGENCY_PRIORITY[b];
};

// ============================================================================
// Scheduling Flexibility
// ============================================================================

export type SchedulingFlexibility = 'exact' | 'flexible' | 'asap';

// ============================================================================
// Auction Status
// ============================================================================

export type AuctionStatus = 'scheduled' | 'live' | 'ending_soon' | 'completed' | 'cancelled' | 'no_bids';

const ENDING_SOON_THRESHOLD = 300000; // 5 minutes in milliseconds

export const calculateAuctionStatus = (
  scheduledStart: Timestamp,
  scheduledEnd: Timestamp,
  now: Timestamp,
  hasBids: boolean,
  isCancelled: boolean
): AuctionStatus => {
  if (isCancelled) return 'cancelled';

  const timeNow = now.getTime();
  const timeStart = scheduledStart.getTime();
  const timeEnd = scheduledEnd.getTime();

  if (timeNow < timeStart) return 'scheduled';
  if (timeNow > timeEnd) return hasBids ? 'completed' : 'no_bids';

  const timeRemaining = timeEnd - timeNow;
  return timeRemaining <= ENDING_SOON_THRESHOLD ? 'ending_soon' : 'live';
};

// ============================================================================
// Auction Result Reason
// ============================================================================

export type AuctionResultReason =
  | 'lowest_bid_auto_accepted'
  | 'manually_selected'
  | 'auction_expired_no_bids'
  | 'customer_cancelled'
  | 'reserve_not_met';

// ============================================================================
// Auction Configuration
// ============================================================================

export interface AuctionConfig {
  readonly startTime: Timestamp;
  readonly endTime: Timestamp;
  readonly maxBudget: Money;
  readonly autoAcceptLowest: boolean;
  readonly reservePrice?: Money;
  readonly extensionRules: ExtensionRules;
}

export interface ExtensionRules {
  readonly extendOnLateBid: boolean;
  readonly extensionDuration: Duration;
}

const MIN_AUCTION_DURATION = 3600000; // 1 hour
const MAX_AUCTION_DURATION = 604800000; // 7 days
const MAX_EXTENSION_DURATION = 600000; // 10 minutes

export const createAuctionConfig = (
  startTime: Timestamp,
  endTime: Timestamp,
  maxBudget: Money,
  autoAcceptLowest: boolean,
  reservePrice: Money | undefined,
  extendOnLateBid: boolean,
  extensionDuration: Duration
): AuctionConfig => {
  const duration = endTime.getTime() - startTime.getTime();

  if (duration < MIN_AUCTION_DURATION) {
    throw new Error('Auction duration must be at least 1 hour');
  }
  if (duration > MAX_AUCTION_DURATION) {
    throw new Error('Auction duration cannot exceed 7 days');
  }
  if (reservePrice !== undefined && reservePrice > maxBudget) {
    throw new Error('Reserve price cannot exceed max budget');
  }
  if (extensionDuration > MAX_EXTENSION_DURATION) {
    throw new Error('Extension duration cannot exceed 10 minutes');
  }

  const config: AuctionConfig = {
    startTime,
    endTime,
    maxBudget,
    autoAcceptLowest,
    extensionRules: {
      extendOnLateBid,
      extensionDuration,
    },
    ...(reservePrice !== undefined && { reservePrice }),
  };

  return config;
};

// ============================================================================
// Worker Filter Requirements
// ============================================================================

export interface WorkerFilter {
  readonly minimumRating: number;
  readonly minimumJobsCompleted: number;
  readonly minimumYearsExperience: number;
  readonly requiredCertifications?: readonly string[];
  readonly maxDistanceKm?: number;
}

const MIN_RATING_FILTER = 1.0;
const MAX_RATING_FILTER = 5.0;
const MAX_DISTANCE_KM = 100;

export const createWorkerFilter = (
  minRating: number,
  minJobs: number,
  minYears: number,
  certifications?: readonly string[],
  maxDistance?: number
): WorkerFilter => {
  if (minRating < MIN_RATING_FILTER || minRating > MAX_RATING_FILTER) {
    throw new Error(`Minimum rating must be between ${MIN_RATING_FILTER} and ${MAX_RATING_FILTER}`);
  }
  if (minJobs < 0) {
    throw new Error('Minimum jobs cannot be negative');
  }
  if (minYears < 0) {
    throw new Error('Minimum years cannot be negative');
  }
  if (maxDistance !== undefined && (maxDistance <= 0 || maxDistance > MAX_DISTANCE_KM)) {
    throw new Error(`Max distance must be between 0 and ${MAX_DISTANCE_KM} km`);
  }

  const filter: WorkerFilter = {
    minimumRating: minRating,
    minimumJobsCompleted: minJobs,
    minimumYearsExperience: minYears,
    ...(certifications && { requiredCertifications: certifications }),
    ...(maxDistance !== undefined && { maxDistanceKm: maxDistance }),
  };

  return filter;
};

// ============================================================================
// Bid Validation
// ============================================================================

export const isBidValid = (
  bidAmount: Money,
  maxBudget: Money,
  currentLowestBid: Money | null
): boolean => {
  if (bidAmount > maxBudget) return false;
  if (currentLowestBid === null) return true;
  return bidAmount < currentLowestBid;
};

export const meetsReservePrice = (
  bidAmount: Money,
  reservePrice: Money | undefined
): boolean => {
  if (reservePrice === undefined) return true;
  return bidAmount >= reservePrice;
};
