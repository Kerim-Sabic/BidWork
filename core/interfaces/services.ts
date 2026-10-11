/**
 * External Service Interfaces (Ports)
 * Define contracts for external integrations
 * Maximum file length: 200 lines
 */

import type { UUID, Money, PhoneNumber } from '../value-objects/common';

// ============================================================================
// Real-Time Messaging Service
// ============================================================================

export type AuctionEventType =
  | 'AUCTION_STARTED'
  | 'NEW_BID'
  | 'BID_OUTBID'
  | 'VIEWER_COUNT_UPDATE'
  | 'AUCTION_ENDING_SOON'
  | 'AUCTION_EXTENDED'
  | 'AUCTION_ENDED'
  | 'AUCTION_CANCELLED';

export interface AuctionEvent {
  readonly type: AuctionEventType;
  readonly auctionId: UUID;
  readonly payload: Record<string, unknown>;
  readonly timestamp: Date;
}

export interface IRealtimeService {
  // Publish events to auction channels
  publishAuctionEvent(event: AuctionEvent): Promise<void>;

  // Subscribe to auction updates
  subscribeToAuction(auctionId: UUID, callback: (event: AuctionEvent) => void): void;
  unsubscribeFromAuction(auctionId: UUID): void;

  // Connection management
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
}

// ============================================================================
// Payment Service (Stripe Integration)
// ============================================================================

export interface PaymentIntent {
  readonly id: string;
  readonly amount: Money;
  readonly status: 'requires_payment_method' | 'requires_confirmation' | 'succeeded' | 'canceled';
  readonly clientSecret: string;
}

export interface IPaymentService {
  // Create payment intent for escrow
  createPaymentIntent(amount: Money, metadata: Record<string, string>): Promise<PaymentIntent>;

  // Capture held funds
  capturePayment(paymentIntentId: string): Promise<void>;

  // Refund payment
  refundPayment(paymentIntentId: string, amount?: Money): Promise<void>;

  // Worker payouts
  createPayout(
    workerId: UUID,
    amount: Money,
    speed: 'instant' | 'standard'
  ): Promise<{ id: string; estimatedArrival: Date }>;

  // Verify payment status
  getPaymentStatus(paymentIntentId: string): Promise<PaymentIntent['status']>;
}

// ============================================================================
// SMS/OTP Service
// ============================================================================

export interface IOTPService {
  // Send OTP code
  sendOTP(phoneNumber: PhoneNumber): Promise<{ success: boolean; expiresAt: Date }>;

  // Verify OTP code
  verifyOTP(phoneNumber: PhoneNumber, code: string): Promise<boolean>;

  // Resend OTP
  resendOTP(phoneNumber: PhoneNumber): Promise<{ success: boolean }>;
}

// ============================================================================
// File Storage Service
// ============================================================================

export interface UploadedFile {
  readonly id: UUID;
  readonly url: string;
  readonly thumbnailUrl?: string;
  readonly size: number;
  readonly mimeType: string;
}

export interface IStorageService {
  // Upload files (job photos, etc.)
  uploadFile(
    file: File | Buffer,
    folder: string,
    options?: { generateThumbnail?: boolean }
  ): Promise<UploadedFile>;

  // Delete files
  deleteFile(fileId: UUID): Promise<void>;

  // Get signed URL for private files
  getSignedUrl(fileId: UUID, expiresIn: number): Promise<string>;
}

// ============================================================================
// Notification Service
// ============================================================================

export type NotificationType =
  | 'auction_started'
  | 'new_bid'
  | 'outbid'
  | 'auction_ending_soon'
  | 'auction_won'
  | 'job_accepted'
  | 'payment_received'
  | 'job_completed'
  | 'review_received';

export interface Notification {
  readonly type: NotificationType;
  readonly userId: UUID;
  readonly title: string;
  readonly body: string;
  readonly data?: Record<string, unknown>;
}

export interface INotificationService {
  // Send push notification
  sendPushNotification(notification: Notification): Promise<void>;

  // Send batch notifications
  sendBatchNotifications(notifications: Notification[]): Promise<void>;

  // Register device token
  registerDevice(userId: UUID, deviceToken: string): Promise<void>;

  // Unregister device
  unregisterDevice(deviceToken: string): Promise<void>;
}

// ============================================================================
// Chat Service
// ============================================================================

export interface ChatMessage {
  readonly id: UUID;
  readonly channelId: UUID;
  readonly senderId: UUID;
  readonly content: string;
  readonly type: 'text' | 'image' | 'voice' | 'location';
  readonly metadata?: Record<string, unknown>;
  readonly createdAt: Date;
}

export interface IChatService {
  // Create channel
  createChannel(participants: UUID[]): Promise<UUID>;

  // Send message
  sendMessage(channelId: UUID, message: Omit<ChatMessage, 'id' | 'createdAt'>): Promise<ChatMessage>;

  // Get channel messages
  getMessages(channelId: UUID, limit?: number, before?: UUID): Promise<ChatMessage[]>;

  // Subscribe to new messages
  subscribeToChannel(channelId: UUID, callback: (message: ChatMessage) => void): void;
  unsubscribeFromChannel(channelId: UUID): void;

  // Mark as read
  markAsRead(channelId: UUID, userId: UUID): Promise<void>;
}

// ============================================================================
// Anti-Bypass Content Filter
// ============================================================================

export interface ContentFilterResult {
  readonly isClean: boolean;
  readonly violations: string[];
  readonly cleanedContent?: string;
}

export interface IContentFilterService {
  // Filter messages for contact info
  filterMessage(content: string): Promise<ContentFilterResult>;

  // Check job description for violations
  validateJobDescription(content: string): Promise<ContentFilterResult>;
}

// ============================================================================
// Analytics Service
// ============================================================================

export interface AnalyticsEvent {
  readonly userId: UUID;
  readonly eventName: string;
  readonly properties: Record<string, unknown>;
  readonly timestamp: Date;
}

export interface IAnalyticsService {
  // Track events
  trackEvent(event: AnalyticsEvent): Promise<void>;

  // Track page view
  trackPageView(userId: UUID, page: string): Promise<void>;
}
