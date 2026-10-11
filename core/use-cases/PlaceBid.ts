/**
 * Place Bid Use Case
 * Maximum file length: 200 lines, Maximum function length: 20 lines
 */

import type { IAuctionRepository, IWorkerRepository } from '../interfaces/repositories';
import type { IRealtimeService } from '../interfaces/services';
import type { UUID, Timestamp, Money, Duration } from '../value-objects/common';
import { createBid, addBidToAuction, isAuctionActive } from '../entities/Auction';

// ============================================================================
// Command DTO
// ============================================================================

export interface PlaceBidCommand {
  readonly auctionId: UUID;
  readonly workerId: UUID;
  readonly amount: Money;
  readonly estimatedDuration: Duration;
  readonly proposedScheduleStart: Date;
  readonly proposedScheduleEnd: Date;
  readonly notes?: string;
}

// ============================================================================
// Result DTO
// ============================================================================

export interface PlaceBidResult {
  readonly success: boolean;
  readonly bidId?: UUID;
  readonly errors?: string[];
}

// ============================================================================
// Use Case
// ============================================================================

export class PlaceBidUseCase {
  constructor(
    private readonly auctionRepository: IAuctionRepository,
    private readonly workerRepository: IWorkerRepository,
    private readonly realtimeService: IRealtimeService
  ) {}

  async execute(command: PlaceBidCommand): Promise<PlaceBidResult> {
    const validationErrors = await this.validateCommand(command);
    if (validationErrors.length > 0) {
      return { success: false, errors: validationErrors };
    }

    const auction = await this.auctionRepository.findById(command.auctionId);
    if (!auction) {
      return { success: false, errors: ['Auction not found'] };
    }

    const result = await this.placeBid(auction, command);
    return result;
  }

  private async validateCommand(command: PlaceBidCommand): Promise<string[]> {
    const errors: string[] = [];

    const worker = await this.workerRepository.findById(command.workerId);
    if (!worker) {
      errors.push('Worker not found');
      return errors;
    }

    if (worker.trustScore.isActive === false) {
      errors.push('Worker account is banned');
    }

    this.validateScheduling(command, errors);
    return errors;
  }

  private validateScheduling(command: PlaceBidCommand, errors: string[]): void {
    if (command.proposedScheduleStart >= command.proposedScheduleEnd) {
      errors.push('Invalid schedule: end must be after start');
    }

    const now = new Date();
    if (command.proposedScheduleStart < now) {
      errors.push('Schedule cannot be in the past');
    }
  }

  private async placeBid(auction: Auction, command: PlaceBidCommand) {
    if (!isAuctionActive(auction)) {
      return { success: false, errors: ['Auction is not active'] };
    }

    const bid = this.createBidFromCommand(command);
    const updatedAuction = this.addBidToAuctionEntity(auction, bid);

    await this.auctionRepository.save(updatedAuction);
    await this.publishBidEvent(bid, auction);

    return { success: true, bidId: bid.id };
  }

  private createBidFromCommand(command: PlaceBidCommand) {
    const bidId = crypto.randomUUID() as UUID;
    const now = new Date() as Timestamp;

    const bidParams = {
      id: bidId,
      auctionId: command.auctionId,
      workerId: command.workerId,
      amount: command.amount,
      estimatedDuration: command.estimatedDuration,
      proposedScheduleStart: command.proposedScheduleStart,
      proposedScheduleEnd: command.proposedScheduleEnd,
      submittedAt: now,
      ...(command.notes && { notes: command.notes }),
    };

    return createBid(bidParams);
  }

  private addBidToAuctionEntity(auction: Auction, bid: Bid) {
    const now = new Date() as Timestamp;
    const maxBudget = 999999 as Money; // Should come from job posting

    return addBidToAuction(auction, bid, maxBudget, now);
  }

  private async publishBidEvent(bid: Bid, auction: Auction): Promise<void> {
    await this.realtimeService.publishAuctionEvent({
      type: 'NEW_BID',
      auctionId: auction.id,
      payload: {
        bidId: bid.id,
        amount: bid.amount,
        workerId: bid.workerId,
        isNewLeader: bid.isLeading,
      },
      timestamp: new Date(),
    });
  }
}

// Import types for compilation
type Auction = import('../entities/Auction').Auction;
type Bid = import('../entities/Auction').Bid;
