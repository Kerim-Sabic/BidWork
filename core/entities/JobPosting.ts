/**
 * Job Posting Entity
 * Maximum file length: 200 lines
 */

import type { UUID, Timestamp } from '../value-objects/common';
import type { DateRange } from '../value-objects/common';
import type {
  JobStatus,
  JobUrgency,
  SchedulingFlexibility,
  AuctionConfig,
  WorkerFilter,
} from '../value-objects/auction';
import type { TradeCategory } from '../value-objects/user';

// ============================================================================
// Media File Interface
// ============================================================================

export interface MediaFile {
  readonly id: UUID;
  readonly url: string;
  readonly type: 'image' | 'video';
  readonly thumbnailUrl?: string;
  readonly uploadedAt: Timestamp;
}

// ============================================================================
// Service Area (Privacy-Preserved Location)
// ============================================================================

export interface ServiceArea {
  readonly city: string;
  readonly district: string;
  readonly exactAddress?: string; // Revealed only after acceptance
}

// ============================================================================
// Job Posting Entity
// ============================================================================

export interface JobPosting {
  readonly id: UUID;
  readonly customerId: UUID;
  readonly status: JobStatus;
  readonly category: TradeCategory;
  readonly title: string;
  readonly description: string;
  readonly mediaAttachments: readonly MediaFile[];
  readonly urgency: JobUrgency;
  readonly serviceArea: ServiceArea;
  readonly preferredDateRange: DateRange;
  readonly flexibility: SchedulingFlexibility;
  readonly auctionConfig: AuctionConfig;
  readonly workerRequirements: WorkerFilter;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ============================================================================
// Job Posting Factory
// ============================================================================

export const createJobPosting = (params: {
  id: UUID;
  customerId: UUID;
  category: TradeCategory;
  title: string;
  description: string;
  urgency: JobUrgency;
  serviceArea: ServiceArea;
  preferredDateRange: DateRange;
  flexibility: SchedulingFlexibility;
  auctionConfig: AuctionConfig;
  workerRequirements: WorkerFilter;
  createdAt: Timestamp;
}): JobPosting => {
  validateJobTitle(params.title);
  validateJobDescription(params.description);

  return {
    ...params,
    status: 'draft',
    mediaAttachments: [],
    updatedAt: params.createdAt,
  };
};

// ============================================================================
// Job Posting Mutations
// ============================================================================

export const publishJobPosting = (job: JobPosting): JobPosting => {
  if (job.status !== 'draft') {
    throw new Error('Only draft jobs can be published');
  }

  return {
    ...job,
    status: 'auction_scheduled',
    updatedAt: new Date() as Timestamp,
  };
};

export const addMediaAttachment = (
  job: JobPosting,
  media: MediaFile
): JobPosting => {
  const maxAttachments = 5;
  if (job.mediaAttachments.length >= maxAttachments) {
    throw new Error(`Cannot add more than ${maxAttachments} attachments`);
  }

  return {
    ...job,
    mediaAttachments: [...job.mediaAttachments, media],
    updatedAt: new Date() as Timestamp,
  };
};

export const removeMediaAttachment = (
  job: JobPosting,
  mediaId: UUID
): JobPosting => {
  return {
    ...job,
    mediaAttachments: job.mediaAttachments.filter((m) => m.id !== mediaId),
    updatedAt: new Date() as Timestamp,
  };
};

export const updateJobStatus = (
  job: JobPosting,
  status: JobStatus
): JobPosting => {
  return {
    ...job,
    status,
    updatedAt: new Date() as Timestamp,
  };
};

export const revealExactAddress = (
  job: JobPosting,
  exactAddress: string
): JobPosting => {
  return {
    ...job,
    serviceArea: {
      ...job.serviceArea,
      exactAddress,
    },
    updatedAt: new Date() as Timestamp,
  };
};

export const cancelJobPosting = (job: JobPosting): JobPosting => {
  const cancellableStatuses: JobStatus[] = [
    'draft',
    'auction_scheduled',
    'auction_live',
  ];

  if (!cancellableStatuses.includes(job.status)) {
    throw new Error(`Cannot cancel job in ${job.status} status`);
  }

  return updateJobStatus(job, 'cancelled');
};

// ============================================================================
// Job Posting Queries
// ============================================================================

export const isJobEditable = (job: JobPosting): boolean => {
  return job.status === 'draft';
};

export const isJobActive = (job: JobPosting): boolean => {
  const activeStatuses: JobStatus[] = [
    'auction_scheduled',
    'auction_live',
    'auction_ended',
    'contract_pending',
    'in_progress',
  ];
  return activeStatuses.includes(job.status);
};

export const canStartAuction = (job: JobPosting, now: Timestamp): boolean => {
  if (job.status !== 'auction_scheduled') {
    return false;
  }

  return now >= job.auctionConfig.startTime;
};

export const getJobSummary = (job: JobPosting): string => {
  const MAX_SUMMARY_LENGTH = 100;
  if (job.description.length <= MAX_SUMMARY_LENGTH) {
    return job.description;
  }
  return `${job.description.substring(0, MAX_SUMMARY_LENGTH)}...`;
};

// ============================================================================
// Validation
// ============================================================================

const validateJobTitle = (title: string): void => {
  const MIN_TITLE_LENGTH = 10;
  const MAX_TITLE_LENGTH = 100;

  if (title.trim().length < MIN_TITLE_LENGTH) {
    throw new Error(`Title must be at least ${MIN_TITLE_LENGTH} characters`);
  }

  if (title.length > MAX_TITLE_LENGTH) {
    throw new Error(`Title cannot exceed ${MAX_TITLE_LENGTH} characters`);
  }
};

const validateJobDescription = (description: string): void => {
  const MIN_DESCRIPTION_LENGTH = 20;
  const MAX_DESCRIPTION_LENGTH = 2000;

  if (description.trim().length < MIN_DESCRIPTION_LENGTH) {
    throw new Error(`Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`);
  }

  if (description.length > MAX_DESCRIPTION_LENGTH) {
    throw new Error(`Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters`);
  }
};
