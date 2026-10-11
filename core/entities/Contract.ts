/**
 * Service Contract Entity
 * Maximum file length: 200 lines
 */

import type { UUID, Timestamp, Money } from '../value-objects/common';
import type { ContractStatus, EscrowStatus } from '../value-objects/contract';
import {
  canTransitionTo,
  calculatePaymentBreakdown,
  shouldAutoConfirm,
} from '../value-objects/contract';

// ============================================================================
// Contract Entity
// ============================================================================

export interface ServiceContract {
  readonly id: UUID;
  readonly jobPostingId: UUID;
  readonly auctionId: UUID;
  readonly winningBidId: UUID;
  readonly customerId: UUID;
  readonly workerId: UUID;
  readonly status: ContractStatus;
  readonly agreedAmount: Money;
  readonly platformFee: Money;
  readonly workerPayout: Money;
  readonly escrowStatus: EscrowStatus;
  readonly escrowReleasedAt?: Timestamp;
  readonly scheduledDate: Date;
  readonly actualCompletionDate?: Date;
  readonly chatChannelId: UUID;
  readonly disputeId?: UUID;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly completionMarkedAt?: Timestamp;
}

// ============================================================================
// Contract Factory
// ============================================================================

export const createContract = (params: {
  id: UUID;
  jobPostingId: UUID;
  auctionId: UUID;
  winningBidId: UUID;
  customerId: UUID;
  workerId: UUID;
  agreedAmount: Money;
  feeRate: number;
  scheduledDate: Date;
  chatChannelId: UUID;
  createdAt: Timestamp;
}): ServiceContract => {
  const breakdown = calculatePaymentBreakdown(params.agreedAmount, params.feeRate);

  return {
    id: params.id,
    jobPostingId: params.jobPostingId,
    auctionId: params.auctionId,
    winningBidId: params.winningBidId,
    customerId: params.customerId,
    workerId: params.workerId,
    status: 'pending_payment',
    agreedAmount: breakdown.agreedAmount,
    platformFee: breakdown.platformFee,
    workerPayout: breakdown.workerPayout,
    escrowStatus: 'awaiting_deposit',
    scheduledDate: params.scheduledDate,
    chatChannelId: params.chatChannelId,
    createdAt: params.createdAt,
    updatedAt: params.createdAt,
  };
};

// ============================================================================
// Contract Mutations
// ============================================================================

export const fundEscrow = (
  contract: ServiceContract,
  now: Timestamp
): ServiceContract => {
  if (contract.status !== 'pending_payment') {
    throw new Error('Contract must be in pending_payment status');
  }

  return {
    ...contract,
    status: 'payment_held',
    escrowStatus: 'funded',
    updatedAt: now,
  };
};

export const startWork = (
  contract: ServiceContract,
  now: Timestamp
): ServiceContract => {
  if (contract.status !== 'payment_held') {
    throw new Error('Cannot start work until payment is held');
  }

  return {
    ...contract,
    status: 'in_progress',
    updatedAt: now,
  };
};

export const markComplete = (
  contract: ServiceContract,
  now: Timestamp
): ServiceContract => {
  if (contract.status !== 'in_progress') {
    throw new Error('Contract must be in progress');
  }

  return {
    ...contract,
    status: 'pending_completion',
    completionMarkedAt: now,
    updatedAt: now,
  };
};

export const confirmCompletion = (
  contract: ServiceContract,
  now: Timestamp
): ServiceContract => {
  if (contract.status !== 'pending_completion') {
    throw new Error('Contract must be pending completion');
  }

  return {
    ...contract,
    status: 'completed',
    actualCompletionDate: now,
    escrowStatus: 'released_to_worker',
    escrowReleasedAt: now,
    updatedAt: now,
  };
};

export const autoConfirmIfExpired = (
  contract: ServiceContract,
  now: Timestamp
): ServiceContract => {
  if (
    contract.status === 'pending_completion' &&
    contract.completionMarkedAt &&
    shouldAutoConfirm(contract.completionMarkedAt, now)
  ) {
    return confirmCompletion(contract, now);
  }

  return contract;
};

export const openDispute = (
  contract: ServiceContract,
  disputeId: UUID,
  now: Timestamp
): ServiceContract => {
  const validStatuses: ContractStatus[] = ['in_progress', 'pending_completion'];

  if (!validStatuses.includes(contract.status)) {
    throw new Error('Cannot open dispute in current contract status');
  }

  return {
    ...contract,
    status: 'disputed',
    escrowStatus: 'held_for_dispute',
    disputeId,
    updatedAt: now,
  };
};

export const cancelContract = (
  contract: ServiceContract,
  cancelledBy: 'customer' | 'worker',
  now: Timestamp
): ServiceContract => {
  const newStatus: ContractStatus =
    cancelledBy === 'customer' ? 'cancelled_by_customer' : 'cancelled_by_worker';

  if (!canTransitionTo(contract.status, newStatus)) {
    throw new Error(`Cannot cancel contract from ${contract.status} status`);
  }

  return {
    ...contract,
    status: newStatus,
    escrowStatus: 'refunded_to_customer',
    updatedAt: now,
  };
};

export const resolveDispute = (
  contract: ServiceContract,
  resolution: 'release_to_worker' | 'refund_to_customer',
  now: Timestamp
): ServiceContract => {
  if (contract.status !== 'disputed') {
    throw new Error('Contract must be disputed');
  }

  const isReleased = resolution === 'release_to_worker';

  const baseResult = {
    ...contract,
    status: 'completed' as const,
    escrowStatus: isReleased ? ('released_to_worker' as const) : ('refunded_to_customer' as const),
    escrowReleasedAt: now,
    updatedAt: now,
  };

  return isReleased
    ? { ...baseResult, actualCompletionDate: now }
    : baseResult;
};

// ============================================================================
// Contract Queries
// ============================================================================

export const isContractActive = (contract: ServiceContract): boolean => {
  const activeStatuses: ContractStatus[] = [
    'pending_payment',
    'payment_held',
    'in_progress',
    'pending_completion',
  ];
  return activeStatuses.includes(contract.status);
};

export const canCustomerCancel = (contract: ServiceContract): boolean => {
  const cancellableStatuses: ContractStatus[] = [
    'pending_payment',
    'payment_held',
  ];
  return cancellableStatuses.includes(contract.status);
};

export const canWorkerCancel = (contract: ServiceContract): boolean => {
  const cancellableStatuses: ContractStatus[] = ['payment_held'];
  return cancellableStatuses.includes(contract.status);
};

export const isEscrowFunded = (contract: ServiceContract): boolean => {
  return contract.escrowStatus !== 'awaiting_deposit';
};

export const getRemainingConfirmationTime = (
  contract: ServiceContract,
  now: Timestamp
): number => {
  if (!contract.completionMarkedAt) {
    return 0;
  }

  const CONFIRMATION_WINDOW = 172800000; // 48 hours
  const elapsed = now.getTime() - contract.completionMarkedAt.getTime();
  return Math.max(0, CONFIRMATION_WINDOW - elapsed);
};
