/**
 * Contract & Payment Domain Value Objects
 * Maximum file length: 200 lines
 */

import type { Timestamp, Money } from './common';

// ============================================================================
// Contract Status
// ============================================================================

export type ContractStatus =
  | 'pending_payment'
  | 'payment_held'
  | 'in_progress'
  | 'pending_completion'
  | 'completed'
  | 'disputed'
  | 'cancelled_by_customer'
  | 'cancelled_by_worker';

export const isContractActive = (status: ContractStatus): boolean => {
  const activeStatuses: ContractStatus[] = [
    'pending_payment',
    'payment_held',
    'in_progress',
    'pending_completion',
  ];
  return activeStatuses.includes(status);
};

export const isContractCancelled = (status: ContractStatus): boolean => {
  return status === 'cancelled_by_customer' || status === 'cancelled_by_worker';
};

export const canTransitionTo = (
  from: ContractStatus,
  to: ContractStatus
): boolean => {
  const validTransitions: Record<ContractStatus, ContractStatus[]> = {
    pending_payment: ['payment_held', 'cancelled_by_customer'],
    payment_held: ['in_progress', 'cancelled_by_customer', 'cancelled_by_worker'],
    in_progress: ['pending_completion', 'disputed', 'cancelled_by_worker'],
    pending_completion: ['completed', 'disputed'],
    completed: [],
    disputed: ['completed', 'cancelled_by_customer', 'cancelled_by_worker'],
    cancelled_by_customer: [],
    cancelled_by_worker: [],
  };

  return validTransitions[from]?.includes(to) ?? false;
};

// ============================================================================
// Escrow Status
// ============================================================================

export type EscrowStatus =
  | 'awaiting_deposit'
  | 'funded'
  | 'released_to_worker'
  | 'refunded_to_customer'
  | 'held_for_dispute';

export const isEscrowFunded = (status: EscrowStatus): boolean => {
  return status !== 'awaiting_deposit';
};

export const canReleaseEscrow = (status: EscrowStatus): boolean => {
  return status === 'funded';
};

export const canRefundEscrow = (status: EscrowStatus): boolean => {
  return status === 'funded' || status === 'held_for_dispute';
};

// ============================================================================
// Payment Calculation
// ============================================================================

export interface PaymentBreakdown {
  readonly agreedAmount: Money;
  readonly platformFee: Money;
  readonly workerPayout: Money;
}

export const calculatePaymentBreakdown = (
  agreedAmount: Money,
  feeRate: number
): PaymentBreakdown => {
  if (feeRate < 0 || feeRate > 1) {
    throw new Error('Fee rate must be between 0 and 1');
  }

  const platformFee = Math.round(agreedAmount * feeRate) as Money;
  const workerPayout = (agreedAmount - platformFee) as Money;

  return {
    agreedAmount,
    platformFee,
    workerPayout,
  };
};

// ============================================================================
// Completion Confirmation
// ============================================================================

const COMPLETION_CONFIRMATION_WINDOW = 172800000; // 48 hours in milliseconds

export const isWithinConfirmationWindow = (
  completionMarkedAt: Timestamp,
  now: Timestamp
): boolean => {
  const elapsed = now.getTime() - completionMarkedAt.getTime();
  return elapsed <= COMPLETION_CONFIRMATION_WINDOW;
};

export const shouldAutoConfirm = (
  completionMarkedAt: Timestamp,
  now: Timestamp
): boolean => {
  return !isWithinConfirmationWindow(completionMarkedAt, now);
};

// ============================================================================
// Dispute Reasons
// ============================================================================

export type DisputeReason =
  | 'work_not_completed'
  | 'work_quality_issues'
  | 'worker_no_show'
  | 'customer_unavailable'
  | 'description_mismatch'
  | 'payment_dispute'
  | 'safety_concern'
  | 'other';

export const DISPUTE_REASON_LABELS: Record<DisputeReason, string> = {
  work_not_completed: 'Work Not Completed',
  work_quality_issues: 'Quality Issues',
  worker_no_show: 'Worker Did Not Show Up',
  customer_unavailable: 'Customer Unavailable',
  description_mismatch: 'Job Description Mismatch',
  payment_dispute: 'Payment Dispute',
  safety_concern: 'Safety Concern',
  other: 'Other',
};

export const isValidDisputeReason = (value: string): value is DisputeReason => {
  return Object.keys(DISPUTE_REASON_LABELS).includes(value);
};

// ============================================================================
// Cancellation Policy
// ============================================================================

export interface CancellationPenalty {
  readonly shouldApplyStrike: boolean;
  readonly refundAmount: Money;
  readonly reason: string;
}

const VALID_CANCELLATION_REASONS = [
  'customer_requested_cancellation',
  'documented_emergency',
  'job_description_materially_different',
  'safety_concern_verified',
] as const;

export const calculateCancellationPenalty = (
  contractStatus: ContractStatus,
  escrowAmount: Money,
  cancellationReason: string,
  cancelledBy: 'customer' | 'worker'
): CancellationPenalty => {
  const isValidReason = VALID_CANCELLATION_REASONS.includes(
    cancellationReason as typeof VALID_CANCELLATION_REASONS[number]
  );

  // No strike if valid reason
  if (isValidReason) {
    return {
      shouldApplyStrike: false,
      refundAmount: escrowAmount,
      reason: 'Valid cancellation reason provided',
    };
  }

  // Customer cancellation after work started
  if (cancelledBy === 'customer' && contractStatus === 'in_progress') {
    return {
      shouldApplyStrike: true,
      refundAmount: (escrowAmount * 0.5) as Money, // 50% refund
      reason: 'Customer cancelled after work commenced',
    };
  }

  // Worker cancellation after commitment
  if (cancelledBy === 'worker' && contractStatus !== 'pending_payment') {
    return {
      shouldApplyStrike: true,
      refundAmount: escrowAmount, // Full refund to customer
      reason: 'Worker cancelled after commitment',
    };
  }

  // Default: no strike, full refund
  return {
    shouldApplyStrike: false,
    refundAmount: escrowAmount,
    reason: 'Cancellation before work commenced',
  };
};

// ============================================================================
// Payout Options
// ============================================================================

export type PayoutSpeed = 'instant' | 'standard';

export interface PayoutOption {
  readonly speed: PayoutSpeed;
  readonly fee: Money;
  readonly estimatedArrival: string;
}

const INSTANT_PAYOUT_FEE_RATE = 0.01; // 1%
const STANDARD_PAYOUT_FEE = 0 as Money;

export const getPayoutOptions = (amount: Money): PayoutOption[] => {
  const instantFee = Math.round(amount * INSTANT_PAYOUT_FEE_RATE) as Money;

  return [
    {
      speed: 'instant',
      fee: instantFee,
      estimatedArrival: 'Within 30 minutes',
    },
    {
      speed: 'standard',
      fee: STANDARD_PAYOUT_FEE,
      estimatedArrival: 'Next Friday',
    },
  ];
};
