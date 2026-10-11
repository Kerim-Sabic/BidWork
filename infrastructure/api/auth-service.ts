/**
 * Authentication Service
 * Handles phone-based auth with OTP
 */

import type { IOTPService } from '@/core/interfaces/services';
import type { PhoneNumber } from '@/core/value-objects/common';
import { supabase } from './supabase-client';

export class SupabaseAuthService implements IOTPService {
  async sendOTP(phoneNumber: PhoneNumber): Promise<{ success: boolean; expiresAt: Date }> {
    const { error } = await supabase.auth.signInWithOtp({
      phone: phoneNumber,
    });

    if (error) {
      throw new Error(`Failed to send OTP: ${error.message}`);
    }

    const expiresAt = new Date(Date.now() + 600000); // 10 minutes

    return {
      success: true,
      expiresAt,
    };
  }

  async verifyOTP(phoneNumber: PhoneNumber, code: string): Promise<boolean> {
    const { error } = await supabase.auth.verifyOtp({
      phone: phoneNumber,
      token: code,
      type: 'sms',
    });

    return error === null;
  }

  async resendOTP(phoneNumber: PhoneNumber): Promise<{ success: boolean }> {
    const result = await this.sendOTP(phoneNumber);
    return { success: result.success };
  }

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  }

  async getCurrentUser() {
    const { data } = await supabase.auth.getUser();
    return data.user;
  }

  async getSession() {
    const { data } = await supabase.auth.getSession();
    return data.session;
  }
}

export const authService = new SupabaseAuthService();
