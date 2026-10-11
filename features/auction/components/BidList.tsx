/**
 * Bid List Component
 * Shows recent bids with animations
 */

'use client';

import type { Bid } from '@/core/entities/Auction';
import { formatMoney } from '@/core/value-objects/common';
import { Card } from '@/shared/ui/Card';
import { cn } from '@/shared/utils/cn';

interface BidListProps {
  bids: readonly Bid[];
  maxVisible?: number;
}

export const BidList = ({ bids, maxVisible = 10 }: BidListProps) => {
  const sortedBids = [...bids].sort((a, b) => a.amount - b.amount).slice(0, maxVisible);

  if (sortedBids.length === 0) {
    return <EmptyBids />;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-title-sm font-semibold mb-3">Recent Bids</h3>
      {sortedBids.map((bid, index) => (
        <BidCard key={bid.id} bid={bid} rank={index + 1} />
      ))}
    </div>
  );
};

const BidCard = ({ bid, rank }: { bid: Bid; rank: number }) => {
  return (
    <Card
      elevation={bid.isLeading ? 3 : 1}
      className={cn(
        'transition-all duration-300 animate-bid-pop',
        bid.isLeading && 'ring-2 ring-success-500 bg-success-50'
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <RankBadge rank={rank} isLeading={bid.isLeading} />
          <div>
            <p className="font-mono font-bold text-title">{formatMoney(bid.amount)}</p>
            <p className="text-caption text-neutral-500">
              {getTimeSince(bid.submittedAt)}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-body-sm font-medium">{getWorkerDisplay(bid.workerId)}</p>
          {bid.isLeading && (
            <span className="inline-block px-2 py-1 bg-success-100 text-success-700 text-micro rounded-full">
              Leading
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};

const RankBadge = ({ rank, isLeading }: { rank: number; isLeading: boolean }) => (
  <div
    className={cn(
      'w-8 h-8 rounded-full flex items-center justify-center font-bold text-body-sm',
      isLeading ? 'bg-success-500 text-white' : 'bg-neutral-100 text-neutral-600'
    )}
  >
    #{rank}
  </div>
);

const EmptyBids = () => (
  <Card className="text-center py-8">
    <p className="text-body text-neutral-500">No bids yet</p>
    <p className="text-caption text-neutral-400 mt-1">Be the first to bid!</p>
  </Card>
);

const getTimeSince = (timestamp: Date): string => {
  const seconds = Math.floor((Date.now() - timestamp.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
};

const getWorkerDisplay = (workerId: string): string => {
  const hash = workerId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const displayNum = (hash % 9000) + 1000;
  return `Worker #${displayNum}`;
};
