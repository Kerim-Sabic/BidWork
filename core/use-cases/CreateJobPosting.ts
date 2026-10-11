/**
 * Create Job Posting Use Case
 * Maximum file length: 200 lines, Maximum function length: 20 lines
 */

import type { IJobPostingRepository } from '../interfaces/repositories';
import type { IContentFilterService } from '../interfaces/services';
import type { UUID, Timestamp } from '../value-objects/common';
import type { DateRange } from '../value-objects/common';
import type {
  JobUrgency,
  SchedulingFlexibility,
  AuctionConfig,
  WorkerFilter,
} from '../value-objects/auction';
import type { TradeCategory } from '../value-objects/user';
import type { ServiceArea } from '../entities/JobPosting';
import { createJobPosting } from '../entities/JobPosting';

// ============================================================================
// Command DTO
// ============================================================================

export interface CreateJobPostingCommand {
  readonly customerId: UUID;
  readonly category: TradeCategory;
  readonly title: string;
  readonly description: string;
  readonly urgency: JobUrgency;
  readonly serviceArea: ServiceArea;
  readonly preferredDateRange: DateRange;
  readonly flexibility: SchedulingFlexibility;
  readonly auctionConfig: AuctionConfig;
  readonly workerRequirements: WorkerFilter;
}

// ============================================================================
// Result DTO
// ============================================================================

export interface CreateJobPostingResult {
  readonly success: boolean;
  readonly jobId?: UUID;
  readonly errors?: string[];
}

// ============================================================================
// Use Case
// ============================================================================

export class CreateJobPostingUseCase {
  constructor(
    private readonly jobRepository: IJobPostingRepository,
    private readonly contentFilter: IContentFilterService
  ) {}

  async execute(command: CreateJobPostingCommand): Promise<CreateJobPostingResult> {
    const validationErrors = await this.validateCommand(command);
    if (validationErrors.length > 0) {
      return { success: false, errors: validationErrors };
    }

    const job = this.createJob(command);
    const savedJob = await this.jobRepository.save(job);

    return { success: true, jobId: savedJob.id };
  }

  private async validateCommand(
    command: CreateJobPostingCommand
  ): Promise<string[]> {
    const errors: string[] = [];

    const titleFilter = await this.contentFilter.validateJobDescription(command.title);
    if (!titleFilter.isClean) {
      errors.push(...titleFilter.violations);
    }

    const descFilter = await this.contentFilter.validateJobDescription(
      command.description
    );
    if (!descFilter.isClean) {
      errors.push(...descFilter.violations);
    }

    this.validateAuctionTiming(command, errors);
    return errors;
  }

  private validateAuctionTiming(
    command: CreateJobPostingCommand,
    errors: string[]
  ): void {
    const now = new Date();
    const startTime = command.auctionConfig.startTime;

    const minFutureTime = 3600000; // 1 hour
    if (startTime.getTime() - now.getTime() < minFutureTime) {
      errors.push('Auction must start at least 1 hour in the future');
    }
  }

  private createJob(command: CreateJobPostingCommand) {
    const jobId = crypto.randomUUID() as UUID;
    const now = new Date() as Timestamp;

    return createJobPosting({
      id: jobId,
      customerId: command.customerId,
      category: command.category,
      title: command.title,
      description: command.description,
      urgency: command.urgency,
      serviceArea: command.serviceArea,
      preferredDateRange: command.preferredDateRange,
      flexibility: command.flexibility,
      auctionConfig: command.auctionConfig,
      workerRequirements: command.workerRequirements,
      createdAt: now,
    });
  }
}
