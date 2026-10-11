/**
 * Application Constants
 * All magic numbers and strings extracted here
 */

// ============================================================================
// Timing Constants
// ============================================================================

export const MILLISECONDS_IN_SECOND = 1000;
export const SECONDS_IN_MINUTE = 60;
export const MINUTES_IN_HOUR = 60;
export const HOURS_IN_DAY = 24;

export const MILLISECONDS_IN_MINUTE = MILLISECONDS_IN_SECOND * SECONDS_IN_MINUTE;
export const MILLISECONDS_IN_HOUR = MILLISECONDS_IN_MINUTE * MINUTES_IN_HOUR;
export const MILLISECONDS_IN_DAY = MILLISECONDS_IN_HOUR * HOURS_IN_DAY;

// Auction specific
export const AUCTION_ENDING_SOON_THRESHOLD_MS = 5 * MILLISECONDS_IN_MINUTE; // 5 minutes
export const AUCTION_EXTENSION_DURATION_MS = 2 * MILLISECONDS_IN_MINUTE; // 2 minutes
export const MIN_AUCTION_DURATION_MS = 1 * MILLISECONDS_IN_HOUR; // 1 hour
export const MAX_AUCTION_DURATION_MS = 7 * MILLISECONDS_IN_DAY; // 7 days

// Contract specific
export const COMPLETION_CONFIRMATION_WINDOW_MS = 48 * MILLISECONDS_IN_HOUR; // 48 hours

// ============================================================================
// Trust & Safety Constants
// ============================================================================

export const MAX_CANCELLATIONS = 3;
export const STRIKE_EXPIRY_MONTHS = 12;

export const VALID_CANCELLATION_REASONS = [
  'customer_requested_cancellation',
  'documented_emergency',
  'job_description_materially_different',
  'safety_concern_verified',
] as const;

// ============================================================================
// Worker Tier Constants
// ============================================================================

export const WORKER_TIER_CONFIG = {
  bronze: { jobsRequired: 0, minRating: 0, feeRate: 0.15 },
  silver: { jobsRequired: 50, minRating: 4.0, feeRate: 0.12 },
  gold: { jobsRequired: 150, minRating: 4.3, feeRate: 0.10 },
  platinum: { jobsRequired: 500, minRating: 4.5, feeRate: 0.07 },
  elite: { jobsRequired: 1000, minRating: 4.7, feeRate: 0.05 },
} as const;

// ============================================================================
// Validation Constants
// ============================================================================

export const MIN_JOB_TITLE_LENGTH = 10;
export const MAX_JOB_TITLE_LENGTH = 100;
export const MIN_JOB_DESCRIPTION_LENGTH = 20;
export const MAX_JOB_DESCRIPTION_LENGTH = 2000;
export const MAX_BID_NOTES_LENGTH = 500;
export const MAX_MEDIA_ATTACHMENTS = 5;

// ============================================================================
// Rating Constants
// ============================================================================

export const MIN_RATING = 1.0;
export const MAX_RATING = 5.0;
export const MIN_REVIEW_LENGTH = 20;

// ============================================================================
// Payment Constants
// ============================================================================

export const INSTANT_PAYOUT_FEE_RATE = 0.01; // 1%
export const STANDARD_PAYOUT_FEE = 0; // Free

// ============================================================================
// Distance Constants
// ============================================================================

export const MAX_DISTANCE_KM = 100;

// ============================================================================
// WebSocket Event Types
// ============================================================================

export const WS_EVENTS = {
  AUCTION_STARTED: 'AUCTION_STARTED',
  NEW_BID: 'NEW_BID',
  BID_OUTBID: 'BID_OUTBID',
  VIEWER_COUNT_UPDATE: 'VIEWER_COUNT_UPDATE',
  AUCTION_ENDING_SOON: 'AUCTION_ENDING_SOON',
  AUCTION_EXTENDED: 'AUCTION_EXTENDED',
  AUCTION_ENDED: 'AUCTION_ENDED',
  AUCTION_CANCELLED: 'AUCTION_CANCELLED',
} as const;

// ============================================================================
// API Routes
// ============================================================================

export const API_ROUTES = {
  jobs: {
    create: '/api/jobs',
    getById: (id: string) => `/api/jobs/${id}`,
    update: (id: string) => `/api/jobs/${id}`,
    delete: (id: string) => `/api/jobs/${id}`,
    list: '/api/jobs',
  },
  auctions: {
    getById: (id: string) => `/api/auctions/${id}`,
    placeBid: (id: string) => `/api/auctions/${id}/bid`,
    subscribe: (id: string) => `/api/auctions/${id}/subscribe`,
  },
  contracts: {
    fund: (id: string) => `/api/contracts/${id}/fund`,
    complete: (id: string) => `/api/contracts/${id}/complete`,
    dispute: (id: string) => `/api/contracts/${id}/dispute`,
  },
  auth: {
    sendOTP: '/api/auth/send-otp',
    verifyOTP: '/api/auth/verify-otp',
    signOut: '/api/auth/signout',
  },
} as const;
