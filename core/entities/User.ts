/**
 * User Entity - Core Domain Model
 * Maximum file length: 200 lines
 */

import type { UUID, Timestamp, PhoneNumber } from '../value-objects/common';
import type { Location } from '../value-objects/common';
import type { UserRole, VerificationStatus, TrustScore } from '../value-objects/user';

// ============================================================================
// User Entity Interface
// ============================================================================

export interface User {
  readonly id: UUID;
  readonly role: UserRole;
  readonly phoneNumber: PhoneNumber;
  readonly verificationStatus: VerificationStatus;
  readonly location: Location;
  readonly trustScore: TrustScore;
  readonly displayIdentifier: string;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ============================================================================
// User Factory
// ============================================================================

export const createUser = (params: {
  id: UUID;
  role: UserRole;
  phoneNumber: PhoneNumber;
  location: Location;
  trustScore: TrustScore;
  createdAt: Timestamp;
}): User => {
  const displayIdentifier = generateDisplayIdentifier(params.role, params.id);

  return {
    id: params.id,
    role: params.role,
    phoneNumber: params.phoneNumber,
    verificationStatus: 'phone_verified',
    location: params.location,
    trustScore: params.trustScore,
    displayIdentifier,
    createdAt: params.createdAt,
    updatedAt: params.createdAt,
  };
};

// ============================================================================
// User Mutations
// ============================================================================

export const updateUserLocation = (user: User, location: Location): User => {
  return {
    ...user,
    location,
    updatedAt: new Date() as Timestamp,
  };
};

export const updateVerificationStatus = (
  user: User,
  status: VerificationStatus
): User => {
  return {
    ...user,
    verificationStatus: status,
    updatedAt: new Date() as Timestamp,
  };
};

export const updateTrustScore = (user: User, trustScore: TrustScore): User => {
  return {
    ...user,
    trustScore,
    updatedAt: new Date() as Timestamp,
  };
};

export const incrementCancellations = (user: User): User => {
  const newCancellationCount = user.trustScore.cancellationCount + 1;
  const maxCancellations = 3;
  const isActive = newCancellationCount < maxCancellations;

  const updatedTrustScore: TrustScore = {
    ...user.trustScore,
    cancellationCount: newCancellationCount,
    isActive,
  };

  return updateTrustScore(user, updatedTrustScore);
};

export const incrementCompletedTransactions = (user: User): User => {
  const updatedTrustScore: TrustScore = {
    ...user.trustScore,
    completedTransactions: user.trustScore.completedTransactions + 1,
  };

  return updateTrustScore(user, updatedTrustScore);
};

// ============================================================================
// User Queries
// ============================================================================

export const isUserBanned = (user: User): boolean => {
  return !user.trustScore.isActive;
};

export const canUserCreateJob = (user: User): boolean => {
  return user.role === 'customer' && !isUserBanned(user);
};

export const canUserBid = (user: User): boolean => {
  return user.role === 'worker' && !isUserBanned(user);
};

export const isUserVerified = (
  user: User,
  requiredLevel: VerificationStatus
): boolean => {
  const levels: Record<VerificationStatus, number> = {
    unverified: 0,
    phone_verified: 1,
    identity_verified: 2,
    professional_verified: 3,
  };

  return levels[user.verificationStatus] >= levels[requiredLevel];
};

// ============================================================================
// Display Identifier Generation
// ============================================================================

const generateDisplayIdentifier = (role: UserRole, id: UUID): string => {
  const prefix = role === 'customer' ? 'Customer' : 'Worker';
  const hash = hashUUID(id);
  return `${prefix} #${hash}`;
};

const hashUUID = (uuid: UUID): string => {
  let hash = 0;
  for (let i = 0; i < uuid.length; i++) {
    const char = uuid.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  const positiveHash = Math.abs(hash);
  const fourDigits = positiveHash % 10000;
  return fourDigits.toString().padStart(4, '0');
};

// ============================================================================
// User Validation
// ============================================================================

export const validateUserForJobCreation = (user: User): string[] => {
  const errors: string[] = [];

  if (user.role !== 'customer') {
    errors.push('Only customers can create jobs');
  }

  if (isUserBanned(user)) {
    errors.push('User is banned and cannot create jobs');
  }

  if (!isUserVerified(user, 'phone_verified')) {
    errors.push('Phone verification required');
  }

  return errors;
};

export const validateUserForBidding = (user: User): string[] => {
  const errors: string[] = [];

  if (user.role !== 'worker') {
    errors.push('Only workers can place bids');
  }

  if (isUserBanned(user)) {
    errors.push('User is banned and cannot bid');
  }

  if (!isUserVerified(user, 'phone_verified')) {
    errors.push('Phone verification required');
  }

  return errors;
};
