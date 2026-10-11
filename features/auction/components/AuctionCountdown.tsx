/**
 * Auction Countdown Timer
 * Live countdown with visual urgency indicators
 */

'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/shared/utils/cn';
import type { Duration } from '@/core/value-objects/common';

interface CountdownProps {
  endTime: Date;
  onExpire?: () => void;
}

const ENDING_SOON_THRESHOLD = 300000; // 5 minutes
const CRITICAL_THRESHOLD = 60000; // 1 minute

export const AuctionCountdown = ({ endTime, onExpire }: CountdownProps) => {
  const [remaining, setRemaining] = useState<Duration>(calculateRemaining(endTime));

  useEffect(() => {
    const interval = setInterval(() => {
      const newRemaining = calculateRemaining(endTime);
      setRemaining(newRemaining);

      if (newRemaining <= 0 && onExpire) {
        onExpire();
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  const urgencyLevel = getUrgencyLevel(remaining);

  return (
    <div className={cn('text-center p-6 rounded-md', getBackgroundColor(urgencyLevel))}>
      <p className="text-caption text-neutral-600 mb-2">Time Remaining</p>
      <div className={cn('text-display-lg font-mono font-bold', getTextColor(urgencyLevel))}>
        {formatTimeRemaining(remaining)}
      </div>
    </div>
  );
};

const calculateRemaining = (endTime: Date): Duration => {
  const now = new Date().getTime();
  const end = endTime.getTime();
  return Math.max(0, end - now) as Duration;
};

const getUrgencyLevel = (remaining: Duration): 'normal' | 'soon' | 'critical' => {
  if (remaining <= CRITICAL_THRESHOLD) return 'critical';
  if (remaining <= ENDING_SOON_THRESHOLD) return 'soon';
  return 'normal';
};

const getBackgroundColor = (level: ReturnType<typeof getUrgencyLevel>) => {
  const colors = {
    normal: 'bg-neutral-50',
    soon: 'bg-warning-50',
    critical: 'bg-error-50 animate-pulse-slow',
  };
  return colors[level];
};

const getTextColor = (level: ReturnType<typeof getUrgencyLevel>) => {
  const colors = {
    normal: 'text-neutral-900',
    soon: 'text-warning-600',
    critical: 'text-error-600',
  };
  return colors[level];
};

const formatTimeRemaining = (duration: Duration): string => {
  const seconds = Math.floor(duration / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  const h = hours.toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');

  return `${h}:${m}:${s}`;
};
