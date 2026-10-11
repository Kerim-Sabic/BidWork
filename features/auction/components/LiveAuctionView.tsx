/**
 * Live Auction View
 * Main auction screen with real-time updates
 */

'use client';

import { useEffect } from 'react';
import { useAuctionStore } from '../store/useAuctionStore';
import { AuctionCountdown } from './AuctionCountdown';
import { BidList } from './BidList';
import { Card, CardContent, CardHeader } from '@/shared/ui/Card';
import { formatMoney } from '@/core/value-objects/common';
import type { UUID } from '@/core/value-objects/common';

interface LiveAuctionProps {
  auctionId: UUID;
}

export const LiveAuctionView = ({ auctionId }: LiveAuctionProps) => {
  const auction = useAuctionStore((state) => state.getAuctionById(auctionId));
  const subscribeToAuction = useAuctionStore((state) => state.subscribeToAuction);
  const unsubscribeFromAuction = useAuctionStore((state) => state.unsubscribeFromAuction);

  useEffect(() => {
    subscribeToAuction(auctionId);
    return () => unsubscribeFromAuction(auctionId);
  }, [auctionId, subscribeToAuction, unsubscribeFromAuction]);

  if (!auction) {
    return <LoadingState />;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <StatusBar status={auction.status} viewers={auction.activeViewers} />
      <AuctionCountdown endTime={auction.scheduledEndAt} />
      <CurrentLowestBid bid={auction.currentLowestBid} />
      <BidList bids={auction.bids} />
    </div>
  );
};

const StatusBar = ({ status, viewers }: { status: string; viewers: number }) => (
  <div className="flex items-center justify-between">
    <StatusBadge status={status} />
    <ViewerCount count={viewers} />
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const config = getStatusConfig(status);
  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${config.bg} ${config.text}`}>
      <span className={`w-2 h-2 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
};

const ViewerCount = ({ count }: { count: number }) => (
  <span className="text-body-sm text-neutral-600 flex items-center gap-1">
    👁 {count} watching
  </span>
);

const CurrentLowestBid = ({ bid }: { bid: typeof useAuctionStore.prototype.getCurrentLowestBid }) => {
  if (!bid) {
    return <NoBidsYet />;
  }

  return (
    <Card elevation={3} className="bg-gradient-to-br from-success-50 to-white">
      <CardHeader>
        <p className="text-caption text-neutral-600">Current Lowest Bid</p>
      </CardHeader>
      <CardContent>
        <div className="text-display font-mono font-bold text-success-600">
          {formatMoney(bid.amount)}
        </div>
      </CardContent>
    </Card>
  );
};

const NoBidsYet = () => (
  <Card className="text-center py-8 bg-neutral-50">
    <p className="text-title text-neutral-600">No bids yet</p>
    <p className="text-caption text-neutral-500 mt-2">Waiting for the first bid...</p>
  </Card>
);

const LoadingState = () => (
  <div className="max-w-4xl mx-auto p-4 text-center">
    <div className="animate-pulse space-y-4">
      <div className="h-32 bg-neutral-200 rounded-md" />
      <div className="h-48 bg-neutral-200 rounded-md" />
    </div>
  </div>
);

const getStatusConfig = (status: string) => {
  const configs = {
    live: { bg: 'bg-success-100', text: 'text-success-700', dot: 'bg-success-500 animate-pulse', label: 'LIVE' },
    ending_soon: { bg: 'bg-warning-100', text: 'text-warning-700', dot: 'bg-warning-500 animate-pulse', label: 'ENDING SOON' },
    completed: { bg: 'bg-neutral-100', text: 'text-neutral-700', dot: 'bg-neutral-500', label: 'COMPLETED' },
  };
  return configs[status as keyof typeof configs] ?? configs.live;
};
