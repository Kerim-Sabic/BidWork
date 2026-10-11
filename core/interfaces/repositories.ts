/**
 * Repository Interfaces (Ports)
 * Define contracts for data persistence without implementation details
 * Maximum file length: 200 lines
 */

import type { User } from '../entities/User';
import type { Worker } from '../entities/Worker';
import type { JobPosting } from '../entities/JobPosting';
import type { Auction, Bid } from '../entities/Auction';
import type { ServiceContract } from '../entities/Contract';
import type { UUID } from '../value-objects/common';

// ============================================================================
// Base Repository Interface
// ============================================================================

export interface Repository<T> {
  findById(id: UUID): Promise<T | null>;
  save(entity: T): Promise<T>;
  delete(id: UUID): Promise<void>;
}

// ============================================================================
// User Repository
// ============================================================================

export interface IUserRepository extends Repository<User> {
  findByPhoneNumber(phoneNumber: string): Promise<User | null>;
  findByRole(role: 'customer' | 'worker'): Promise<User[]>;
  updateTrustScore(userId: UUID, trustScore: User['trustScore']): Promise<User>;
}

// ============================================================================
// Worker Repository
// ============================================================================

export interface IWorkerRepository extends Repository<Worker> {
  findByTrade(trade: string): Promise<Worker[]>;
  findNearLocation(lat: number, lng: number, radiusKm: number): Promise<Worker[]>;
  findByFilter(filter: {
    minimumRating?: number;
    minimumJobs?: number;
    trades?: string[];
  }): Promise<Worker[]>;
  updatePerformanceMetrics(
    workerId: UUID,
    metrics: Worker['performanceMetrics']
  ): Promise<Worker>;
}

// ============================================================================
// Job Posting Repository
// ============================================================================

export interface IJobPostingRepository extends Repository<JobPosting> {
  findByCustomerId(customerId: UUID): Promise<JobPosting[]>;
  findByStatus(status: JobPosting['status']): Promise<JobPosting[]>;
  findActiveJobs(): Promise<JobPosting[]>;
  updateStatus(jobId: UUID, status: JobPosting['status']): Promise<JobPosting>;
}

// ============================================================================
// Auction Repository
// ============================================================================

export interface IAuctionRepository extends Repository<Auction> {
  findByJobPostingId(jobPostingId: UUID): Promise<Auction | null>;
  findLiveAuctions(): Promise<Auction[]>;
  findScheduledAuctions(): Promise<Auction[]>;
  addBid(auctionId: UUID, bid: Bid): Promise<Auction>;
  updateViewerCount(auctionId: UUID, count: number): Promise<void>;
}

// ============================================================================
// Bid Repository
// ============================================================================

export interface IBidRepository extends Repository<Bid> {
  findByAuctionId(auctionId: UUID): Promise<Bid[]>;
  findByWorkerId(workerId: UUID): Promise<Bid[]>;
  findLowestBidForAuction(auctionId: UUID): Promise<Bid | null>;
}

// ============================================================================
// Contract Repository
// ============================================================================

export interface IContractRepository extends Repository<ServiceContract> {
  findByJobPostingId(jobPostingId: UUID): Promise<ServiceContract | null>;
  findByCustomerId(customerId: UUID): Promise<ServiceContract[]>;
  findByWorkerId(workerId: UUID): Promise<ServiceContract[]>;
  findActiveContracts(): Promise<ServiceContract[]>;
  updateStatus(
    contractId: UUID,
    status: ServiceContract['status']
  ): Promise<ServiceContract>;
  updateEscrowStatus(
    contractId: UUID,
    status: ServiceContract['escrowStatus']
  ): Promise<ServiceContract>;
}

// ============================================================================
// Unit of Work Interface
// ============================================================================

export interface IUnitOfWork {
  users: IUserRepository;
  workers: IWorkerRepository;
  jobPostings: IJobPostingRepository;
  auctions: IAuctionRepository;
  bids: IBidRepository;
  contracts: IContractRepository;

  // Transaction management
  begin(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}
