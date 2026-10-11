/**
 * Auction Entity - Real-Time Auction State
 * Maximum file length: 200 lines
 */

import type { UUID, Timestamp, Money, Duration } from '../value-objects/common';
import type { AuctionStatus, AuctionResultReason } from '../value-objects/auction';
import { calculateAuctionStatus, isBidValid } from '../value-objects/auction';

// ============================================================================
// Bid Entity
// ============================================================================

export interface Bid {
  readonly id: UUID;
  readonly auctionId: UUID;
  readonly workerId: UUID;
  readonly amount: Money;
  readonly estimatedDuration: Duration;
  readonly proposedScheduleStart: Date;
  readonly proposedScheduleEnd: Date;
  readonly notes?: string;
  readonly submittedAt: Timestamp;
  readonly isLeading: boolean;
  readonly wasOutbid: boolean;
  readonly outbidAt?: Timestamp;
}

// ============================================================================
// Auction Entity
// ============================================================================

export interface Auction {
  readonly id: UUID;
  readonly jobPostingId: UUID;
  readonly status: AuctionStatus;
  readonly bids: readonly Bid[];
  readonly currentLowestBid: Bid | null;
  readonly activeViewers: number;
  readonly lastActivityAt: Timestamp;
  readonly scheduledStartAt: Timestamp;
  readonly actualStartedAt?: Timestamp;
  readonly scheduledEndAt: Timestamp;
  readonly actualEndedAt?: Timestamp;
  readonly winningBid?: Bid;
  readonly resultReason?: AuctionResultReason;
}

// ============================================================================
// Auction Factory
// ============================================================================

export const createAuction = (params: {
  id: UUID;
  jobPostingId: UUID;
  scheduledStartAt: Timestamp;
  scheduledEndAt: Timestamp;
}): Auction => {
  return {
    id: params.id,
    jobPostingId: params.jobPostingId,
    status: 'scheduled',
    bids: [],
    currentLowestBid: null,
    activeViewers: 0,
    lastActivityAt: params.scheduledStartAt,
    scheduledStartAt: params.scheduledStartAt,
    scheduledEndAt: params.scheduledEndAt,
  };
};

// ============================================================================
// Bid Factory
// ============================================================================

export const createBid = (params: {
  id: UUID;
  auctionId: UUID;
  workerId: UUID;
  amount: Money;
  estimatedDuration: Duration;
  proposedScheduleStart: Date;
  proposedScheduleEnd: Date;
  notes?: string;
  submittedAt: Timestamp;
}): Bid => {
  const MAX_NOTES_LENGTH = 500;
  if (params.notes && params.notes.length > MAX_NOTES_LENGTH) {
    throw new Error(`Notes cannot exceed ${MAX_NOTES_LENGTH} characters`);
  }

  return {
    ...params,
    isLeading: false,
    wasOutbid: false,
  };
};

// ============================================================================
// Auction Mutations
// ============================================================================

export const startAuction = (auction: Auction, now: Timestamp): Auction => {
  if (auction.status !== 'scheduled') {
    throw new Error('Only scheduled auctions can be started');
  }

  return {
    ...auction,
    status: 'live',
    actualStartedAt: now,
    lastActivityAt: now,
  };
};

export const addBidToAuction = (
  auction: Auction,
  bid: Bid,
  maxBudget: Money,
  now: Timestamp
): Auction => {
  if (auction.status !== 'live' && auction.status !== 'ending_soon') {
    throw new Error('Can only add bids to live auctions');
  }

  if (!isBidValid(bid.amount, maxBudget, auction.currentLowestBid?.amount ?? null)) {
    throw new Error('Invalid bid amount');
  }

  const updatedBids = markPreviousBidsAsOutbid(auction.bids, now);
  const leadingBid = { ...bid, isLeading: true };

  return {
    ...auction,
    bids: [...updatedBids, leadingBid],
    currentLowestBid: leadingBid,
    lastActivityAt: now,
  };
};

export const updateAuctionStatus = (
  auction: Auction,
  now: Timestamp,
  isCancelled: boolean
): Auction => {
  const newStatus = calculateAuctionStatus(
    auction.scheduledStartAt,
    auction.scheduledEndAt,
    now,
    auction.bids.length > 0,
    isCancelled
  );

  return {
    ...auction,
    status: newStatus,
    lastActivityAt: now,
  };
};

export const endAuction = (
  auction: Auction,
  now: Timestamp,
  reason: AuctionResultReason
): Auction => {
  const baseResult = {
    ...auction,
    status: 'completed' as const,
    actualEndedAt: now,
    resultReason: reason,
    lastActivityAt: now,
  };

  return auction.currentLowestBid
    ? { ...baseResult, winningBid: auction.currentLowestBid }
    : baseResult;
};

export const extendAuction = (
  auction: Auction,
  extensionDuration: Duration
): Auction => {
  const newEndTime = new Date(
    auction.scheduledEndAt.getTime() + extensionDuration
  ) as Timestamp;

  return {
    ...auction,
    scheduledEndAt: newEndTime,
    lastActivityAt: new Date() as Timestamp,
  };
};

export const updateViewerCount = (
  auction: Auction,
  count: number
): Auction => {
  return {
    ...auction,
    activeViewers: Math.max(0, count),
  };
};

export const cancelAuction = (auction: Auction, now: Timestamp): Auction => {
  return {
    ...auction,
    status: 'cancelled',
    actualEndedAt: now,
    resultReason: 'customer_cancelled',
    lastActivityAt: now,
  };
};

// ============================================================================
// Auction Queries
// ============================================================================

export const getRemainingTime = (auction: Auction, now: Timestamp): Duration => {
  const remaining = auction.scheduledEndAt.getTime() - now.getTime();
  return Math.max(0, remaining) as Duration;
};

export const getBidCount = (auction: Auction): number => {
  return auction.bids.length;
};

export const hasWorkerBid = (auction: Auction, workerId: UUID): boolean => {
  return auction.bids.some((bid) => bid.workerId === workerId);
};

export const getWorkerBid = (auction: Auction, workerId: UUID): Bid | null => {
  return auction.bids.find((bid) => bid.workerId === workerId) ?? null;
};

export const isAuctionActive = (auction: Auction): boolean => {
  return auction.status === 'live' || auction.status === 'ending_soon';
};

export const shouldExtendAuction = (
  auction: Auction,
  extensionThreshold: Duration,
  now: Timestamp
): boolean => {
  const remaining = getRemainingTime(auction, now);
  return remaining <= extensionThreshold;
};

// ============================================================================
// Helper Functions
// ============================================================================

const markPreviousBidsAsOutbid = (
  bids: readonly Bid[],
  now: Timestamp
): readonly Bid[] => {
  return bids.map((bid) => ({
    ...bid,
    isLeading: false,
    wasOutbid: true,
    outbidAt: now,
  }));
};
