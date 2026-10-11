/**
 * Supabase Database Types
 * Generated from schema - represents database structure
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          role: 'customer' | 'worker';
          phone_number: string;
          verification_status: 'unverified' | 'phone_verified' | 'identity_verified' | 'professional_verified';
          city: string;
          region: string;
          cancellation_count: number;
          completed_transactions: number;
          is_active: boolean;
          display_identifier: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      auctions: {
        Row: {
          id: string;
          job_posting_id: string;
          status: 'scheduled' | 'live' | 'ending_soon' | 'completed' | 'cancelled' | 'no_bids';
          active_viewers: number;
          last_activity_at: string;
          scheduled_start_at: string;
          actual_started_at: string | null;
          scheduled_end_at: string;
          actual_ended_at: string | null;
          winning_bid_id: string | null;
          result_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['auctions']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['auctions']['Insert']>;
      };
      bids: {
        Row: {
          id: string;
          auction_id: string;
          worker_id: string;
          amount_cents: number;
          estimated_duration_ms: number;
          proposed_schedule_start: string;
          proposed_schedule_end: string;
          notes: string | null;
          submitted_at: string;
          is_leading: boolean;
          was_outbid: boolean;
          outbid_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['bids']['Row'], 'id' | 'submitted_at'>;
        Update: Partial<Database['public']['Tables']['bids']['Insert']>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
