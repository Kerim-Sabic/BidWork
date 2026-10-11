/**
 * Auctions Page
 * Browse and view live auctions
 */

'use client';

import { Card, Button } from '@/shared/ui';
import Link from 'next/link';

const MOCK_AUCTIONS: AuctionData[] = [
  { id: '1', title: 'Kitchen Sink Repair', category: 'Plumbing', bids: 4, lowestBid: 85, timeLeft: '2h 34m', status: 'live' },
  { id: '2', title: 'Fence Painting', category: 'Painting', bids: 7, lowestBid: 220, timeLeft: '45m', status: 'ending_soon' },
  { id: '3', title: 'Electrical Outlet Installation', category: 'Electrical', bids: 3, lowestBid: 95, timeLeft: '4h 12m', status: 'live' },
  { id: '4', title: 'Bathroom Tile Repair', category: 'General Handyman', bids: 5, lowestBid: 150, timeLeft: '1h 20m', status: 'live' },
];

const StatusBadge = ({ status }: { status: string }) => {
  const config = status === 'ending_soon'
    ? { bg: 'bg-warning-100', text: 'text-warning-700', dot: 'bg-warning-500', label: 'ENDING SOON' }
    : { bg: 'bg-success-100', text: 'text-success-700', dot: 'bg-success-500', label: 'LIVE' };

  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${config.bg} ${config.text} text-micro font-semibold`}>
      <span className={`w-2 h-2 rounded-full ${config.dot} animate-pulse`} />
      {config.label}
    </span>
  );
};

interface AuctionData {
  id: string;
  title: string;
  category: string;
  bids: number;
  lowestBid: number;
  timeLeft: string;
  status: string;
}

const AuctionHeader = ({ auction }: { auction: AuctionData }) => (
  <div className="flex items-start justify-between">
    <div className="flex-1">
      <h3 className="text-title-sm font-semibold text-neutral-900 group-hover:text-primary-600 transition-colors">
        {auction.title}
      </h3>
      <p className="text-caption text-neutral-500 mt-1">{auction.category}</p>
    </div>
    <StatusBadge status={auction.status} />
  </div>
);

const AuctionStats = ({ auction }: { auction: AuctionData }) => (
  <div className="flex items-center gap-6">
    <div>
      <p className="text-caption text-neutral-500">Current Lowest</p>
      <p className="text-title font-mono font-bold text-success-600">${auction.lowestBid}</p>
    </div>
    <div>
      <p className="text-caption text-neutral-500">Bids</p>
      <p className="text-title font-semibold text-neutral-900">{auction.bids}</p>
    </div>
    <div>
      <p className="text-caption text-neutral-500">Time Left</p>
      <p className="text-body-sm font-medium text-neutral-900">{auction.timeLeft}</p>
    </div>
  </div>
);

const AuctionCard = ({ auction }: { auction: AuctionData }) => (
  <Card className="hover:shadow-elevation-3 transition-all duration-300 group">
    <div className="space-y-4">
      <AuctionHeader auction={auction} />
      <AuctionStats auction={auction} />
      <Link href={`/auctions/${auction.id}`}>
        <Button variant="outline" className="w-full group-hover:bg-primary-50 group-hover:border-primary-500">
          View Auction
        </Button>
      </Link>
    </div>
  </Card>
);

const AuctionsHeader = () => (
  <div className="text-center mb-12 animate-fade-in">
    <h1 className="text-display-lg font-bold text-neutral-900 mb-3">
      Live Auctions
    </h1>
    <p className="text-body text-neutral-600">
      Watch real-time bidding and place your competitive offer
    </p>
  </div>
);

const AuctionsControls = () => (
  <div className="mb-8 flex items-center justify-between">
    <div className="flex items-center gap-3">
      <span className="text-body-sm text-neutral-600">
        {MOCK_AUCTIONS.length} Active Auctions
      </span>
      <span className="w-2 h-2 bg-success-500 rounded-full animate-pulse" />
    </div>
    <div className="flex gap-2">
      <Button variant="outline" size="sm">All Categories</Button>
      <Button variant="outline" size="sm">Sort: Ending Soon</Button>
    </div>
  </div>
);

const AuctionsGrid = () => (
  <div className="grid md:grid-cols-2 gap-6 animate-slide-up">
    {MOCK_AUCTIONS.map((auction) => (
      <AuctionCard key={auction.id} auction={auction} />
    ))}
  </div>
);

export default function AuctionsPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-neutral-50 via-primary-50/20 to-neutral-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto">
          <AuctionsHeader />
          <AuctionsControls />
          <AuctionsGrid />
        </div>
      </div>
    </main>
  );
}
