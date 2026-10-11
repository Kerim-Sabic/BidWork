-- ============================================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- USERS POLICIES
-- ============================================================================

-- Users can view their own data
CREATE POLICY users_select_own ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY users_update_own ON users
  FOR UPDATE
  USING (auth.uid() = id);

-- Anyone can view active users' public info (privacy-preserved)
CREATE POLICY users_select_public ON users
  FOR SELECT
  USING (is_active = true);

-- ============================================================================
-- WORKERS POLICIES
-- ============================================================================

-- Workers can view their own profile
CREATE POLICY workers_select_own ON workers
  FOR SELECT
  USING (auth.uid() = id);

-- Workers can update their own profile
CREATE POLICY workers_update_own ON workers
  FOR UPDATE
  USING (auth.uid() = id);

-- Anyone can view worker profiles (for job matching)
CREATE POLICY workers_select_public ON workers
  FOR SELECT
  USING (true);

-- ============================================================================
-- JOB POSTINGS POLICIES
-- ============================================================================

-- Customers can create their own job postings
CREATE POLICY jobs_insert_own ON job_postings
  FOR INSERT
  WITH CHECK (auth.uid() = customer_id);

-- Customers can view their own jobs
CREATE POLICY jobs_select_own ON job_postings
  FOR SELECT
  USING (auth.uid() = customer_id);

-- Customers can update their own draft jobs
CREATE POLICY jobs_update_own_draft ON job_postings
  FOR UPDATE
  USING (auth.uid() = customer_id AND status = 'draft');

-- Workers can view active job postings
CREATE POLICY jobs_select_active ON job_postings
  FOR SELECT
  USING (
    status IN ('auction_scheduled', 'auction_live', 'auction_ended')
    AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'worker')
  );

-- ============================================================================
-- MEDIA ATTACHMENTS POLICIES
-- ============================================================================

-- Customers can insert media for their own jobs
CREATE POLICY media_insert_own ON media_attachments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM job_postings
      WHERE id = job_posting_id
      AND customer_id = auth.uid()
    )
  );

-- Anyone can view media for visible jobs
CREATE POLICY media_select_public ON media_attachments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM job_postings
      WHERE id = job_posting_id
      AND status IN ('auction_scheduled', 'auction_live', 'auction_ended')
    )
  );

-- ============================================================================
-- AUCTIONS POLICIES
-- ============================================================================

-- Customers can view auctions for their jobs
CREATE POLICY auctions_select_customer ON auctions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM job_postings
      WHERE id = job_posting_id
      AND customer_id = auth.uid()
    )
  );

-- Workers can view live auctions
CREATE POLICY auctions_select_workers ON auctions
  FOR SELECT
  USING (
    status IN ('live', 'ending_soon', 'scheduled')
    AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'worker')
  );

-- ============================================================================
-- BIDS POLICIES
-- ============================================================================

-- Workers can insert bids
CREATE POLICY bids_insert_workers ON bids
  FOR INSERT
  WITH CHECK (
    auth.uid() = worker_id
    AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'worker')
  );

-- Workers can view their own bids
CREATE POLICY bids_select_own ON bids
  FOR SELECT
  USING (auth.uid() = worker_id);

-- Customers can view bids on their auctions
CREATE POLICY bids_select_customer ON bids
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auctions a
      JOIN job_postings j ON a.job_posting_id = j.id
      WHERE a.id = auction_id
      AND j.customer_id = auth.uid()
    )
  );

-- ============================================================================
-- CONTRACTS POLICIES
-- ============================================================================

-- Customers can view their contracts
CREATE POLICY contracts_select_customer ON contracts
  FOR SELECT
  USING (auth.uid() = customer_id);

-- Workers can view their contracts
CREATE POLICY contracts_select_worker ON contracts
  FOR SELECT
  USING (auth.uid() = worker_id);

-- Customers can update their contracts (for confirmations)
CREATE POLICY contracts_update_customer ON contracts
  FOR UPDATE
  USING (auth.uid() = customer_id);

-- Workers can update their contracts (for completion)
CREATE POLICY contracts_update_worker ON contracts
  FOR UPDATE
  USING (auth.uid() = worker_id);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workers_updated_at BEFORE UPDATE ON workers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON job_postings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_auctions_updated_at BEFORE UPDATE ON auctions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contracts_updated_at BEFORE UPDATE ON contracts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FUNCTION: Auto-confirm completion after 48 hours
-- ============================================================================

CREATE OR REPLACE FUNCTION auto_confirm_completion()
RETURNS void AS $$
BEGIN
  UPDATE contracts
  SET
    status = 'completed',
    escrow_status = 'released_to_worker',
    escrow_released_at = NOW(),
    actual_completion_date = NOW()
  WHERE
    status = 'pending_completion'
    AND completion_marked_at IS NOT NULL
    AND NOW() - completion_marked_at > INTERVAL '48 hours';
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- FUNCTION: Update auction status based on time
-- ============================================================================

CREATE OR REPLACE FUNCTION update_auction_statuses()
RETURNS void AS $$
BEGIN
  -- Start scheduled auctions
  UPDATE auctions
  SET status = 'live', actual_started_at = NOW()
  WHERE status = 'scheduled'
  AND NOW() >= scheduled_start_at;

  -- Mark auctions as ending soon (5 minutes remaining)
  UPDATE auctions
  SET status = 'ending_soon'
  WHERE status = 'live'
  AND NOW() >= (scheduled_end_at - INTERVAL '5 minutes');

  -- Complete auctions
  UPDATE auctions
  SET
    status = CASE
      WHEN EXISTS (SELECT 1 FROM bids WHERE auction_id = auctions.id)
      THEN 'completed'::auction_status
      ELSE 'no_bids'::auction_status
    END,
    actual_ended_at = NOW()
  WHERE status IN ('live', 'ending_soon')
  AND NOW() >= scheduled_end_at;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- REALTIME SUBSCRIPTIONS
-- ============================================================================

-- Enable realtime for auctions and bids
ALTER PUBLICATION supabase_realtime ADD TABLE auctions;
ALTER PUBLICATION supabase_realtime ADD TABLE bids;

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Composite indexes for common queries
CREATE INDEX idx_jobs_category_status ON job_postings(category, status);
CREATE INDEX idx_jobs_customer_status ON job_postings(customer_id, status);
CREATE INDEX idx_bids_auction_amount ON bids(auction_id, amount_cents ASC);
CREATE INDEX idx_contracts_parties ON contracts(customer_id, worker_id);
