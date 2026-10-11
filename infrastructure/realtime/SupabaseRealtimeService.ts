/**
 * Supabase Realtime Service Adapter
 * Implements IRealtimeService interface
 */

import type { RealtimeChannel } from '@supabase/supabase-js';
import type { IRealtimeService, AuctionEvent } from '@/core/interfaces/services';
import type { UUID } from '@/core/value-objects/common';
import { supabase } from '../api/supabase-client';

export class SupabaseRealtimeService implements IRealtimeService {
  private channels: Map<string, RealtimeChannel> = new Map();
  private callbacks: Map<string, ((event: AuctionEvent) => void)[]> = new Map();

  async connect(): Promise<void> {
    // Supabase handles connection automatically
    return Promise.resolve();
  }

  async disconnect(): Promise<void> {
    this.channels.forEach((channel) => {
      supabase.removeChannel(channel);
    });
    this.channels.clear();
    this.callbacks.clear();
  }

  isConnected(): boolean {
    return supabase.getChannels().length > 0;
  }

  async publishAuctionEvent(event: AuctionEvent): Promise<void> {
    const channelName = this.getChannelName(event.auctionId);
    const channel = this.getOrCreateChannel(channelName);

    await channel.send({
      type: 'broadcast',
      event: event.type,
      payload: {
        ...event.payload,
        timestamp: event.timestamp.toISOString(),
      },
    });
  }

  subscribeToAuction(auctionId: UUID, callback: (event: AuctionEvent) => void): void {
    const channelName = this.getChannelName(auctionId);
    const channel = this.getOrCreateChannel(channelName);

    this.addCallback(auctionId, callback);

    channel
      .on('broadcast', { event: '*' }, (message: { event: string; payload: unknown }) => {
        this.handleBroadcast(auctionId, message);
      })
      .subscribe();
  }

  unsubscribeFromAuction(auctionId: UUID): void {
    const channelName = this.getChannelName(auctionId);
    const channel = this.channels.get(channelName);

    if (channel) {
      supabase.removeChannel(channel);
      this.channels.delete(channelName);
      this.callbacks.delete(auctionId);
    }
  }

  private getChannelName(auctionId: UUID): string {
    return `auction:${auctionId}`;
  }

  private getOrCreateChannel(channelName: string): RealtimeChannel {
    let channel = this.channels.get(channelName);

    if (!channel) {
      channel = supabase.channel(channelName);
      this.channels.set(channelName, channel);
    }

    return channel;
  }

  private addCallback(auctionId: UUID, callback: (event: AuctionEvent) => void): void {
    const existing = this.callbacks.get(auctionId) ?? [];
    this.callbacks.set(auctionId, [...existing, callback]);
  }

  private handleBroadcast(auctionId: UUID, payload: { event: string; payload: unknown }): void {
    const callbacks = this.callbacks.get(auctionId) ?? [];

    const event: AuctionEvent = {
      type: payload.event as AuctionEvent['type'],
      auctionId,
      payload: payload.payload as Record<string, unknown>,
      timestamp: new Date(),
    };

    callbacks.forEach((cb) => cb(event));
  }
}

export const realtimeService = new SupabaseRealtimeService();
