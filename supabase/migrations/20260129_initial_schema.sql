-- ============================================================================
-- BidWork Database Schema - Production Grade
-- Created: 2026-01-29
-- ============================================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ============================================================================
-- CUSTOM TYPES
-- ============================================================================

CREATE TYPE user_role AS ENUM ('customer', 'worker');
CREATE TYPE verification_status AS ENUM ('unverified', 'phone_verified', 'identity_verified', 'professional_verified');
CREATE TYPE worker_tier_level AS ENUM ('bronze', 'silver', 'gold', 'platinum', 'elite');
CREATE TYPE trade_category AS ENUM ('plumbing', 'electrical', 'carpentry', 'painting', 'hvac', 'roofing', 'landscaping', 'general_handyman', 'cleaning', 'moving');
CREATE TYPE job_status AS ENUM ('draft', 'auction_scheduled', 'auction_live', 'auction_ended', 'contract_pending', 'in_progress', 'completed', 'cancelled');
CREATE TYPE job_urgency AS ENUM ('flexible', 'soon', 'urgent', 'emergency');
CREATE TYPE scheduling_flexibility AS ENUM ('exact', 'flexible', 'asap');
CREATE TYPE auction_status AS ENUM ('scheduled', 'live', 'ending_soon', 'completed', 'cancelled', 'no_bids');
CREATE TYPE auction_result_reason AS ENUM ('lowest_bid_auto_accepted', 'manually_selected', 'auction_expired_no_bids', 'customer_cancelled', 'reserve_not_met');
CREATE TYPE contract_status AS ENUM ('pending_payment', 'payment_held', 'in_progress', 'pending_completion', 'completed', 'disputed', 'cancelled_by_customer', 'cancelled_by_worker');
CREATE TYPE escrow_status AS ENUM ('awaiting_deposit', 'funded', 'released_to_worker', 'refunded_to_customer', 'held_for_dispute');
CREATE TYPE media_type AS ENUM ('image', 'video');

-- ============================================================================
-- USERS TABLE
-- ============================================================================

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role user_role NOT NULL,
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  verification_status verification_status NOT NULL DEFAULT 'unverified',

  -- Location (privacy preserved)
  city VARCHAR(100) NOT NULL,
  region VARCHAR(100) NOT NULL,
  coordinates GEOGRAPHY(POINT) NOT NULL,

  -- Trust Score
  cancellation_count INTEGER NOT NULL DEFAULT 0,
  completed_transactions INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Display identifier (auto-generated)
  display_identifier VARCHAR(50) NOT NULL,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_phone ON users(phone_number);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_location ON users USING GIST(coordinates);
CREATE INDEX idx_users_is_active ON users(is_active) WHERE is_active = true;

-- ============================================================================
-- WORKERS TABLE
-- ============================================================================

CREATE TABLE workers (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

  -- Professional Profile
  trades trade_category[] NOT NULL,
  years_experience INTEGER NOT NULL DEFAULT 0,
  certifications_verified BOOLEAN NOT NULL DEFAULT false,
  tools_owned TEXT[] NOT NULL DEFAULT '{}',

  -- Performance Metrics
  total_jobs_completed INTEGER NOT NULL DEFAULT 0,
  average_rating DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  response_time_avg_ms BIGINT NOT NULL DEFAULT 0,
  completion_rate DECIMAL(4,3) NOT NULL DEFAULT 0.000,
  repeat_customer_rate DECIMAL(4,3) NOT NULL DEFAULT 0.000,

  -- Tier
  tier worker_tier_level NOT NULL DEFAULT 'bronze',

  -- Earnings (in cents)
  total_earned BIGINT NOT NULL DEFAULT 0,
  current_balance BIGINT NOT NULL DEFAULT 0,
  platform_fee_rate DECIMAL(4,3) NOT NULL DEFAULT 0.150,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_workers_trades ON workers USING GIN(trades);
CREATE INDEX idx_workers_tier ON workers(tier);
CREATE INDEX idx_workers_avg_rating ON workers(average_rating);

-- ============================================================================
-- JOB POSTINGS TABLE
-- ============================================================================

CREATE TABLE job_postings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status job_status NOT NULL DEFAULT 'draft',

  -- Job Details
  category trade_category NOT NULL,
  title VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  urgency job_urgency NOT NULL,

  -- Service Area (privacy preserved)
  service_city VARCHAR(100) NOT NULL,
  service_district VARCHAR(100) NOT NULL,
  exact_address TEXT, -- Revealed only after acceptance

  -- Scheduling
  preferred_date_start TIMESTAMPTZ NOT NULL,
  preferred_date_end TIMESTAMPTZ NOT NULL,
  flexibility scheduling_flexibility NOT NULL,

  -- Auction Configuration
  auction_start_time TIMESTAMPTZ NOT NULL,
  auction_end_time TIMESTAMPTZ NOT NULL,
  max_budget_cents BIGINT NOT NULL,
  auto_accept_lowest BOOLEAN NOT NULL DEFAULT false,
  reserve_price_cents BIGINT,
  extend_on_late_bid BOOLEAN NOT NULL DEFAULT true,
  extension_duration_ms BIGINT NOT NULL DEFAULT 120000, -- 2 minutes

  -- Worker Requirements
  minimum_rating DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  minimum_jobs_completed INTEGER NOT NULL DEFAULT 0,
  minimum_years_experience INTEGER NOT NULL DEFAULT 0,
  required_certifications TEXT[],
  max_distance_km INTEGER,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_jobs_customer ON job_postings(customer_id);
CREATE INDEX idx_jobs_status ON job_postings(status);
CREATE INDEX idx_jobs_category ON job_postings(category);
CREATE INDEX idx_jobs_auction_start ON job_postings(auction_start_time);

-- ============================================================================
-- MEDIA ATTACHMENTS TABLE
-- ============================================================================

CREATE TABLE media_attachments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_posting_id UUID NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  type media_type NOT NULL,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_media_job ON media_attachments(job_posting_id);

-- ============================================================================
-- AUCTIONS TABLE
-- ============================================================================

CREATE TABLE auctions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_posting_id UUID NOT NULL UNIQUE REFERENCES job_postings(id) ON DELETE CASCADE,
  status auction_status NOT NULL DEFAULT 'scheduled',

  -- Viewer tracking
  active_viewers INTEGER NOT NULL DEFAULT 0,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Lifecycle
  scheduled_start_at TIMESTAMPTZ NOT NULL,
  actual_started_at TIMESTAMPTZ,
  scheduled_end_at TIMESTAMPTZ NOT NULL,
  actual_ended_at TIMESTAMPTZ,

  -- Result
  winning_bid_id UUID,
  result_reason auction_result_reason,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auctions_job ON auctions(job_posting_id);
CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_scheduled_start ON auctions(scheduled_start_at);

-- ============================================================================
-- BIDS TABLE
-- ============================================================================

CREATE TABLE bids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,

  -- Bid Details
  amount_cents BIGINT NOT NULL,

  -- Proposal
  estimated_duration_ms BIGINT NOT NULL,
  proposed_schedule_start TIMESTAMPTZ NOT NULL,
  proposed_schedule_end TIMESTAMPTZ NOT NULL,
  notes TEXT,

  -- Metadata
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_leading BOOLEAN NOT NULL DEFAULT false,
  was_outbid BOOLEAN NOT NULL DEFAULT false,
  outbid_at TIMESTAMPTZ,

  CONSTRAINT unique_worker_per_auction UNIQUE(auction_id, worker_id)
);

CREATE INDEX idx_bids_auction ON bids(auction_id);
CREATE INDEX idx_bids_worker ON bids(worker_id);
CREATE INDEX idx_bids_amount ON bids(auction_id, amount_cents);
CREATE INDEX idx_bids_leading ON bids(auction_id) WHERE is_leading = true;

-- ============================================================================
-- CONTRACTS TABLE
-- ============================================================================

CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_posting_id UUID NOT NULL UNIQUE REFERENCES job_postings(id) ON DELETE CASCADE,
  auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  winning_bid_id UUID NOT NULL REFERENCES bids(id) ON DELETE CASCADE,

  -- Parties
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,

  -- Status
  status contract_status NOT NULL DEFAULT 'pending_payment',

  -- Financials (in cents)
  agreed_amount_cents BIGINT NOT NULL,
  platform_fee_cents BIGINT NOT NULL,
  worker_payout_cents BIGINT NOT NULL,

  -- Escrow
  escrow_status escrow_status NOT NULL DEFAULT 'awaiting_deposit',
  stripe_payment_intent_id VARCHAR(255),
  escrow_released_at TIMESTAMPTZ,

  -- Fulfillment
  scheduled_date TIMESTAMPTZ NOT NULL,
  actual_completion_date TIMESTAMPTZ,
  completion_marked_at TIMESTAMPTZ,

  -- Communication
  chat_channel_id UUID NOT NULL,

  -- Dispute
  dispute_id UUID,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contracts_job ON contracts(job_posting_id);
CREATE INDEX idx_contracts_customer ON contracts(customer_id);
CREATE INDEX idx_contracts_worker ON contracts(worker_id);
CREATE INDEX idx_contracts_status ON contracts(status);
CREATE INDEX idx_contracts_stripe_intent ON contracts(stripe_payment_intent_id);

-- This schema continues in the next file due to length limits...
