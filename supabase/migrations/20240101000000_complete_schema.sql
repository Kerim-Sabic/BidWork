-- BidWork Complete Database Schema
-- Production-grade schema with RLS, triggers, and event sourcing

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- =============================================================================
-- ENUMS
-- =============================================================================

CREATE TYPE user_role AS ENUM ('customer', 'worker');
CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
CREATE TYPE trade_category AS ENUM ('plumbing', 'electrical', 'carpentry', 'painting', 'hvac', 'roofing', 'landscaping', 'general_handyman');
CREATE TYPE job_status AS ENUM ('draft', 'scheduled', 'live', 'completed', 'cancelled');
CREATE TYPE auction_status AS ENUM ('scheduled', 'live', 'ending_soon', 'completed', 'cancelled', 'no_bids');
CREATE TYPE contract_status AS ENUM ('pending_payment', 'payment_held', 'in_progress', 'pending_completion', 'completed', 'disputed', 'cancelled_by_customer', 'cancelled_by_worker');
CREATE TYPE escrow_status AS ENUM ('awaiting_deposit', 'funded', 'released_to_worker', 'refunded_to_customer', 'held_for_dispute');
CREATE TYPE worker_tier_level AS ENUM ('bronze', 'silver', 'gold', 'platinum', 'elite');
CREATE TYPE urgency_level AS ENUM ('flexible', 'soon', 'urgent', 'emergency');

-- =============================================================================
-- USERS TABLE
-- =============================================================================

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role user_role NOT NULL,
  phone_number TEXT NOT NULL UNIQUE,
  verification_status verification_status DEFAULT 'unverified',

  -- Location
  city TEXT NOT NULL,
  region TEXT NOT NULL,
  coordinates GEOGRAPHY(POINT),

  -- Trust & Safety
  trust_score_cancellation_count INTEGER DEFAULT 0 CHECK (trust_score_cancellation_count >= 0 AND trust_score_cancellation_count <= 3),
  trust_score_completed_transactions INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  is_banned BOOLEAN DEFAULT FALSE,
  banned_at TIMESTAMPTZ,
  ban_reason TEXT,

  -- Privacy
  display_identifier TEXT NOT NULL UNIQUE,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_phone CHECK (phone_number ~ '^\+[1-9]\d{1,14}$')
);

CREATE INDEX idx_users_phone ON users(phone_number);
CREATE INDEX idx_users_location ON users USING GIST(coordinates);
CREATE INDEX idx_users_role ON users(role);

-- =============================================================================
-- WORKERS TABLE (extends users)
-- =============================================================================

CREATE TABLE workers (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

  -- Professional Profile
  trades trade_category[] NOT NULL DEFAULT '{}',
  years_experience INTEGER DEFAULT 0,
  certifications_verified BOOLEAN DEFAULT FALSE,
  tools_owned TEXT[] DEFAULT '{}',

  -- Performance Metrics
  total_jobs_completed INTEGER DEFAULT 0,
  average_rating DECIMAL(2,1) DEFAULT 0.0 CHECK (average_rating >= 0 AND average_rating <= 5.0),
  response_time_avg_seconds INTEGER DEFAULT 0,
  completion_rate DECIMAL(5,2) DEFAULT 0.0 CHECK (completion_rate >= 0 AND completion_rate <= 100),
  repeat_customer_rate DECIMAL(5,2) DEFAULT 0.0,

  -- Tier System
  tier worker_tier_level DEFAULT 'bronze',
  platform_fee_rate DECIMAL(4,3) DEFAULT 0.150 CHECK (platform_fee_rate >= 0 AND platform_fee_rate <= 1),

  -- Earnings
  total_earned_cents BIGINT DEFAULT 0,
  current_balance_cents BIGINT DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workers_tier ON workers(tier);
CREATE INDEX idx_workers_trades ON workers USING GIN(trades);

-- =============================================================================
-- JOB POSTINGS TABLE
-- =============================================================================

CREATE TABLE job_postings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status job_status DEFAULT 'draft',

  -- Job Details
  category trade_category NOT NULL,
  title TEXT NOT NULL CHECK (LENGTH(title) >= 10 AND LENGTH(title) <= 100),
  description TEXT NOT NULL CHECK (LENGTH(description) >= 20 AND LENGTH(description) <= 2000),
  media_urls TEXT[] DEFAULT '{}',
  urgency urgency_level DEFAULT 'soon',

  -- Location (privacy-preserved)
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  exact_address TEXT, -- Only revealed after contract
  service_coordinates GEOGRAPHY(POINT),

  -- Scheduling
  preferred_start_date DATE,
  preferred_end_date DATE,
  flexibility TEXT,

  -- Auction Configuration
  auction_start_time TIMESTAMPTZ,
  auction_end_time TIMESTAMPTZ,
  max_budget_cents INTEGER NOT NULL CHECK (max_budget_cents > 0),
  auto_accept_lowest BOOLEAN DEFAULT TRUE,
  reserve_price_cents INTEGER,
  extend_on_late_bid BOOLEAN DEFAULT TRUE,
  extension_duration_seconds INTEGER DEFAULT 120,

  -- Worker Requirements
  minimum_rating DECIMAL(2,1) DEFAULT 0.0,
  minimum_jobs_completed INTEGER DEFAULT 0,
  minimum_years_experience INTEGER DEFAULT 0,
  required_certifications TEXT[] DEFAULT '{}',
  max_distance_km INTEGER,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_date_range CHECK (preferred_end_date IS NULL OR preferred_end_date >= preferred_start_date),
  CONSTRAINT valid_auction_time CHECK (auction_end_time IS NULL OR auction_end_time > auction_start_time),
  CONSTRAINT valid_reserve CHECK (reserve_price_cents IS NULL OR reserve_price_cents <= max_budget_cents)
);

CREATE INDEX idx_job_postings_customer ON job_postings(customer_id);
CREATE INDEX idx_job_postings_status ON job_postings(status);
CREATE INDEX idx_job_postings_category ON job_postings(category);
CREATE INDEX idx_job_postings_location ON job_postings USING GIST(service_coordinates);

-- =============================================================================
-- AUCTIONS TABLE
-- =============================================================================

CREATE TABLE auctions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_posting_id UUID NOT NULL UNIQUE REFERENCES job_postings(id) ON DELETE CASCADE,
  status auction_status DEFAULT 'scheduled',

  -- Real-time state
  active_viewers INTEGER DEFAULT 0,
  last_activity_at TIMESTAMPTZ DEFAULT NOW(),

  -- Lifecycle timestamps
  scheduled_start_at TIMESTAMPTZ NOT NULL,
  actual_started_at TIMESTAMPTZ,
  scheduled_end_at TIMESTAMPTZ NOT NULL,
  actual_ended_at TIMESTAMPTZ,

  -- Result
  winning_bid_id UUID,
  result_reason TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT valid_auction_schedule CHECK (scheduled_end_at > scheduled_start_at)
);

CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_scheduled_start ON auctions(scheduled_start_at);
CREATE INDEX idx_auctions_job_posting ON auctions(job_posting_id);

-- =============================================================================
-- BIDS TABLE
-- =============================================================================

CREATE TABLE bids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,

  -- Bid Details
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),

  -- Worker's Proposal
  estimated_duration_hours INTEGER,
  proposed_start_date DATE,
  proposed_end_date DATE,
  notes TEXT CHECK (LENGTH(notes) <= 500),

  -- State
  is_leading BOOLEAN DEFAULT FALSE,
  was_outbid BOOLEAN DEFAULT FALSE,
  outbid_at TIMESTAMPTZ,

  -- Timestamps
  submitted_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_worker_per_auction UNIQUE(auction_id, worker_id),
  CONSTRAINT valid_proposal_dates CHECK (proposed_end_date IS NULL OR proposed_end_date >= proposed_start_date)
);

CREATE INDEX idx_bids_auction ON bids(auction_id);
CREATE INDEX idx_bids_worker ON bids(worker_id);
CREATE INDEX idx_bids_amount ON bids(amount_cents);
CREATE INDEX idx_bids_is_leading ON bids(is_leading) WHERE is_leading = TRUE;

-- =============================================================================
-- CONTRACTS TABLE
-- =============================================================================

CREATE TABLE service_contracts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_posting_id UUID NOT NULL REFERENCES job_postings(id),
  auction_id UUID NOT NULL REFERENCES auctions(id),
  winning_bid_id UUID NOT NULL REFERENCES bids(id),

  customer_id UUID NOT NULL REFERENCES users(id),
  worker_id UUID NOT NULL REFERENCES workers(id),

  status contract_status DEFAULT 'pending_payment',

  -- Financials (in cents)
  agreed_amount_cents INTEGER NOT NULL,
  platform_fee_cents INTEGER NOT NULL,
  worker_payout_cents INTEGER NOT NULL,

  -- Escrow
  escrow_status escrow_status DEFAULT 'awaiting_deposit',
  stripe_payment_intent_id TEXT,
  escrow_funded_at TIMESTAMPTZ,
  escrow_released_at TIMESTAMPTZ,

  -- Fulfillment
  scheduled_date DATE,
  work_started_at TIMESTAMPTZ,
  worker_marked_complete_at TIMESTAMPTZ,
  customer_confirmed_at TIMESTAMPTZ,
  actual_completion_date TIMESTAMPTZ,

  -- Communication
  chat_channel_id UUID,

  -- Dispute
  dispute_id UUID,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT valid_financials CHECK (
    agreed_amount_cents = platform_fee_cents + worker_payout_cents
  )
);

CREATE INDEX idx_contracts_customer ON service_contracts(customer_id);
CREATE INDEX idx_contracts_worker ON service_contracts(worker_id);
CREATE INDEX idx_contracts_status ON service_contracts(status);
CREATE INDEX idx_contracts_escrow_status ON service_contracts(escrow_status);

-- =============================================================================
-- AUCTION EVENTS TABLE (Event Sourcing)
-- =============================================================================

CREATE TABLE auction_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL,
  user_id UUID REFERENCES users(id),
  occurred_at TIMESTAMPTZ DEFAULT NOW(),

  -- Metadata
  ip_address INET,
  user_agent TEXT
);

CREATE INDEX idx_auction_events_auction ON auction_events(auction_id, occurred_at);
CREATE INDEX idx_auction_events_type ON auction_events(event_type);

-- =============================================================================
-- RATINGS TABLE
-- =============================================================================

CREATE TABLE ratings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contract_id UUID NOT NULL REFERENCES service_contracts(id),
  reviewer_id UUID NOT NULL REFERENCES users(id),
  reviewee_id UUID NOT NULL REFERENCES users(id),

  -- Ratings
  overall_rating INTEGER NOT NULL CHECK (overall_rating >= 1 AND overall_rating <= 5),
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
  quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
  punctuality_rating INTEGER CHECK (punctuality_rating >= 1 AND punctuality_rating <= 5),
  value_rating INTEGER CHECK (value_rating >= 1 AND value_rating <= 5),

  -- Review
  review_text TEXT CHECK (review_text IS NULL OR LENGTH(review_text) >= 20),
  completion_photo_urls TEXT[] DEFAULT '{}',

  -- Response
  response_text TEXT,
  responded_at TIMESTAMPTZ,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_rating_per_contract_reviewer UNIQUE(contract_id, reviewer_id)
);

CREATE INDEX idx_ratings_reviewee ON ratings(reviewee_id);
CREATE INDEX idx_ratings_contract ON ratings(contract_id);

-- =============================================================================
-- MESSAGES TABLE (In-app chat)
-- =============================================================================

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contract_id UUID NOT NULL REFERENCES service_contracts(id),
  sender_id UUID NOT NULL REFERENCES users(id),

  -- Content
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'photo', 'voice', 'location')),
  content TEXT NOT NULL,
  media_url TEXT,

  -- State
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  was_filtered BOOLEAN DEFAULT FALSE,
  filter_reason TEXT,

  -- Timestamps
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_contract ON messages(contract_id, sent_at);
CREATE INDEX idx_messages_sender ON messages(sender_id);

-- =============================================================================
-- NOTIFICATIONS TABLE
-- =============================================================================

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Notification details
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB,

  -- Actions
  action_url TEXT,
  action_label TEXT,

  -- State
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,

  -- Delivery
  sent_via_push BOOLEAN DEFAULT FALSE,
  push_sent_at TIMESTAMPTZ,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications(user_id) WHERE is_read = FALSE;

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workers_updated_at BEFORE UPDATE ON workers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_job_postings_updated_at BEFORE UPDATE ON job_postings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_auctions_updated_at BEFORE UPDATE ON auctions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contracts_updated_at BEFORE UPDATE ON service_contracts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-generate display identifier for users
CREATE OR REPLACE FUNCTION generate_display_identifier()
RETURNS TRIGGER AS $$
BEGIN
  NEW.display_identifier = NEW.role || ' #' || LPAD((EXTRACT(EPOCH FROM NOW()) * 1000)::TEXT, 10, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER generate_user_display_identifier BEFORE INSERT ON users
  FOR EACH ROW EXECUTE FUNCTION generate_display_identifier();

-- Update auction status to ending_soon
CREATE OR REPLACE FUNCTION check_auction_ending_soon()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'live' AND
     NEW.scheduled_end_at <= NOW() + INTERVAL '5 minutes' AND
     OLD.status != 'ending_soon' THEN
    NEW.status = 'ending_soon';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_auction_ending_soon BEFORE UPDATE ON auctions
  FOR EACH ROW EXECUTE FUNCTION check_auction_ending_soon();

-- Log auction events
CREATE OR REPLACE FUNCTION log_auction_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO auction_events (auction_id, event_type, event_data)
    VALUES (NEW.id, 'AUCTION_CREATED', row_to_json(NEW)::jsonb);
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    INSERT INTO auction_events (auction_id, event_type, event_data)
    VALUES (NEW.id, 'STATUS_CHANGED', jsonb_build_object(
      'old_status', OLD.status,
      'new_status', NEW.status
    ));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER log_auction_changes AFTER INSERT OR UPDATE ON auctions
  FOR EACH ROW EXECUTE FUNCTION log_auction_event();

-- Update bid leading status
CREATE OR REPLACE FUNCTION update_leading_bid()
RETURNS TRIGGER AS $$
BEGIN
  -- Mark all previous bids as not leading
  UPDATE bids
  SET is_leading = FALSE,
      was_outbid = TRUE,
      outbid_at = NOW()
  WHERE auction_id = NEW.auction_id
    AND is_leading = TRUE
    AND id != NEW.id;

  -- Mark new lowest bid as leading
  WITH lowest_bid AS (
    SELECT id
    FROM bids
    WHERE auction_id = NEW.auction_id
    ORDER BY amount_cents ASC
    LIMIT 1
  )
  UPDATE bids
  SET is_leading = TRUE
  WHERE id = (SELECT id FROM lowest_bid);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_bid_leading_status AFTER INSERT ON bids
  FOR EACH ROW EXECUTE FUNCTION update_leading_bid();

-- =============================================================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE auction_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users: Can read own profile, workers can see basic customer info
CREATE POLICY users_select_own ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY users_update_own ON users
  FOR UPDATE USING (auth.uid() = id);

-- Workers: Can read own profile
CREATE POLICY workers_select_own ON workers
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY workers_update_own ON workers
  FOR UPDATE USING (auth.uid() = id);

-- Job Postings: Customers can CRUD own, workers can view matching jobs
CREATE POLICY job_postings_select_own ON job_postings
  FOR SELECT USING (
    auth.uid() = customer_id OR
    (status IN ('live', 'scheduled') AND EXISTS (
      SELECT 1 FROM workers WHERE id = auth.uid()
    ))
  );

CREATE POLICY job_postings_insert_own ON job_postings
  FOR INSERT WITH CHECK (auth.uid() = customer_id);

CREATE POLICY job_postings_update_own ON job_postings
  FOR UPDATE USING (auth.uid() = customer_id);

CREATE POLICY job_postings_delete_own ON job_postings
  FOR DELETE USING (auth.uid() = customer_id);

-- Auctions: Can view if customer or eligible worker
CREATE POLICY auctions_select ON auctions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM job_postings jp
      WHERE jp.id = job_posting_id
      AND (jp.customer_id = auth.uid() OR status IN ('live', 'ending_soon'))
    )
  );

-- Bids: Workers can insert own, view own, customers can view all for their auctions
CREATE POLICY bids_select ON bids
  FOR SELECT USING (
    worker_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM auctions a
      JOIN job_postings jp ON jp.id = a.job_posting_id
      WHERE a.id = auction_id AND jp.customer_id = auth.uid()
    )
  );

CREATE POLICY bids_insert_own ON bids
  FOR INSERT WITH CHECK (auth.uid() = worker_id);

-- Contracts: Can view/update if customer or worker on contract
CREATE POLICY contracts_select_participant ON service_contracts
  FOR SELECT USING (
    auth.uid() = customer_id OR auth.uid() = worker_id
  );

CREATE POLICY contracts_update_participant ON service_contracts
  FOR UPDATE USING (
    auth.uid() = customer_id OR auth.uid() = worker_id
  );

-- Auction Events: Can view if participant
CREATE POLICY auction_events_select ON auction_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auctions a
      JOIN job_postings jp ON jp.id = a.job_posting_id
      WHERE a.id = auction_id
      AND (jp.customer_id = auth.uid() OR EXISTS (
        SELECT 1 FROM bids WHERE auction_id = a.id AND worker_id = auth.uid()
      ))
    )
  );

-- Ratings: Can view all, can insert own
CREATE POLICY ratings_select_all ON ratings
  FOR SELECT USING (TRUE);

CREATE POLICY ratings_insert_own ON ratings
  FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

-- Messages: Can view/insert if participant in contract
CREATE POLICY messages_select_contract_participant ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM service_contracts
      WHERE id = contract_id
      AND (customer_id = auth.uid() OR worker_id = auth.uid())
    )
  );

CREATE POLICY messages_insert_contract_participant ON messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM service_contracts
      WHERE id = contract_id
      AND (customer_id = auth.uid() OR worker_id = auth.uid())
    )
  );

-- Notifications: Can view/update own
CREATE POLICY notifications_select_own ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY notifications_update_own ON notifications
  FOR UPDATE USING (auth.uid() = user_id);
