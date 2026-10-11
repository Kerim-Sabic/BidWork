/**
 * Auction Store
 * Manages real-time auction state with Zustand
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Auction, Bid } from '@/core/entities/Auction';
import type { UUID } from '@/core/value-objects/common';
import type { AuctionEvent } from '@/core/interfaces/services';
import { realtimeService } from '@/infrastructure/realtime/SupabaseRealtimeService';

interface AuctionState {
  auctions: Map<UUID, Auction>;
  subscriptions: Set<UUID>;
  isConnected: boolean;
}

interface AuctionActions {
  subscribeToAuction: (auctionId: UUID) => void;
  unsubscribeFromAuction: (auctionId: UUID) => void;
  handleAuctionEvent: (event: AuctionEvent) => void;
  getAuctionById: (auctionId: UUID) => Auction | undefined;
  getCurrentLowestBid: (auctionId: UUID) => Bid | null;
}

type AuctionStore = AuctionState & AuctionActions;

export const useAuctionStore = create<AuctionStore>()(
  immer((set, get) => ({
    // Initial state
    auctions: new Map(),
    subscriptions: new Set(),
    isConnected: false,

    // Actions
    subscribeToAuction: (auctionId) => {
      const { subscriptions } = get();

      if (subscriptions.has(auctionId)) {
        return;
      }

      realtimeService.subscribeToAuction(auctionId, (event) => {
        get().handleAuctionEvent(event);
      });

      set((state) => {
        state.subscriptions.add(auctionId);
        state.isConnected = true;
      });
    },

    unsubscribeFromAuction: (auctionId) => {
      realtimeService.unsubscribeFromAuction(auctionId);

      set((state) => {
        state.subscriptions.delete(auctionId);
        state.isConnected = state.subscriptions.size > 0;
      });
    },

    handleAuctionEvent: (event) => {
      set((state) => {
        const auction = state.auctions.get(event.auctionId);
        if (!auction) return;

        switch (event.type) {
          case 'NEW_BID': {
            const bid = event.payload as unknown as Bid;
            (auction as { bids: Bid[] }).bids = [...auction.bids, bid];
            if (bid.isLeading) {
              (auction as { currentLowestBid: Bid | null }).currentLowestBid = bid;
            }
            break;
          }
          case 'AUCTION_ENDING_SOON':
            (auction as { status: string }).status = 'ending_soon';
            break;
          case 'AUCTION_ENDED':
            (auction as { status: string }).status = 'completed';
            break;
          case 'VIEWER_COUNT_UPDATE': {
            const count = event.payload.count as number;
            (auction as { activeViewers: number }).activeViewers = count;
            break;
          }
        }
      });
    },

    getAuctionById: (auctionId) => {
      return get().auctions.get(auctionId);
    },

    getCurrentLowestBid: (auctionId) => {
      const auction = get().auctions.get(auctionId);
      return auction?.currentLowestBid ?? null;
    },
  }))
);
