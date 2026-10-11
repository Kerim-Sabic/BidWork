# BidWork - Real-Time Reverse Auction Marketplace

A production-grade, real-time reverse auction marketplace connecting homeowners with verified blue-collar professionals. Built with Apple-tier design excellence, Netflix-level real-time infrastructure, and Stripe-grade payment security.

## Core Vision

BidWork enables customers to post jobs and have workers compete through reverse auctions, where workers bid DOWN to offer the best price. Every architectural decision demonstrates mastery of separation of concerns, event-driven systems, and zero-trust security principles.

## Architecture

### Clean Architecture / Hexagonal Architecture

```
┌─────────────────────────────────────────┐
│          Presentation Layer             │
│  (Next.js App Router, React Components) │
└─────────────┬───────────────────────────┘
              │
┌─────────────▼───────────────────────────┐
│         Application Layer               │
│    (Use Cases, Business Logic)          │
└─────────────┬───────────────────────────┘
              │
┌─────────────▼───────────────────────────┐
│           Domain Layer                  │
│  (Entities, Value Objects, Events)      │
└─────────────┬───────────────────────────┘
              │
┌─────────────▼───────────────────────────┐
│       Infrastructure Layer              │
│  (Supabase, Stripe, External Services)  │
└─────────────────────────────────────────┘
```

### Folder Structure

```
/BidWork
  /core                     # Domain layer (zero dependencies)
    /entities              # Domain entities
    /value-objects         # Immutable value objects
    /domain-events         # Domain events
    /interfaces            # Port definitions
    /use-cases             # Application business logic

  /features                # Feature modules (self-contained)
    /auction               # Auction feature
    /jobs                  # Job posting feature
    /payments              # Payment processing
    /chat                  # In-app communication
    /ratings               # Review system
    /workers               # Worker profiles
    /users                 # User management

  /infrastructure          # External adapters
    /api                   # API adapters
    /realtime              # WebSocket/Realtime
    /storage               # File storage
    /payments              # Payment integration

  /shared                  # Cross-cutting concerns
    /ui                    # Design system components
    /hooks                 # Shared React hooks
    /utils                 # Utility functions
    /constants             # Application constants
    /types                 # Shared TypeScript types
```

### Key Architectural Patterns

- **Clean Architecture**: Domain layer has zero dependencies
- **CQRS**: Command Query Responsibility Segregation for auction operations
- **Event Sourcing**: Full audit trail for all auction state changes
- **Repository Pattern**: Data access abstraction with Unit of Work
- **Dependency Injection**: No hard-coded dependencies
- **Interface Segregation**: Focused, single-purpose interfaces

## Domain Model

### Core Entities

#### User
- Roles: Customer or Worker
- Phone-based authentication (privacy-first)
- Trust score with three-strike cancellation policy
- Auto-generated display identifiers (e.g., "Worker #4821")
- Location for proximity matching

#### Worker (extends User)
- Professional profile (trades, experience, certifications)
- Performance metrics (rating, completion rate, response time)
- Tier-based platform fees (Bronze 15% → Elite 5%)
- Earnings tracking and payout management

#### Job Posting
- Category, title, description with media attachments
- Privacy-preserved location (exact address revealed after acceptance)
- Scheduling preferences with flexibility options
- Auction configuration (timing, budget, auto-accept rules)
- Worker requirements filter

#### Auction
- Real-time bidding with WebSocket updates
- Live viewer count for competitive urgency
- Automatic status transitions (scheduled → live → ending_soon → completed)
- Anti-sniping protection with auction extensions
- Winning bid determination logic

#### Bid
- Worker's price proposal with estimated duration
- Proposed schedule and optional notes
- Leading bid tracking with outbid notifications
- One bid per worker per auction constraint

#### Service Contract
- Escrow-based payment flow via Stripe
- Status lifecycle from pending_payment to completed
- 48-hour completion confirmation window
- Dispute resolution support
- Chat channel activation upon acceptance

## Database Schema

### Tables
- `users` - User accounts with roles and trust scores
- `workers` - Worker-specific profile and performance data
- `job_postings` - Customer job listings with auction config
- `media_attachments` - Job photos/videos
- `auctions` - Live auction state tracking
- `bids` - Worker bid submissions
- `contracts` - Service agreements and payment tracking

### Row Level Security (RLS)
All tables have comprehensive RLS policies ensuring:
- Users can only view/edit their own data
- Privacy-preserved information hiding until contract acceptance
- Role-based access control (customers vs workers)
- Auction visibility based on status and participation

## Technology Stack

### Frontend
- **Next.js 14** - App Router, Server Components, Server Actions
- **React 18** - UI library with concurrent features
- **TypeScript 5.3** - Strict mode with exhaustive type checking
- **Tailwind CSS** - Utility-first styling with custom design system
- **Zustand** - Lightweight state management with Immer

### Backend
- **Supabase** - PostgreSQL database with realtime subscriptions
- **Stripe** - Payment processing and escrow management
- **Twilio** - SMS/OTP for phone verification

### Infrastructure
- **Vercel** - Deployment and hosting (recommended)
- **PostGIS** - Geospatial queries for location matching
- **Edge Functions** - Low-latency bid validation

## Code Quality Standards

### Enforced Throughout
- Maximum function length: **20 lines**
- Maximum file length: **200 lines**
- Cyclomatic complexity: **≤ 5 per function**
- **Zero** nested ternaries
- **Zero** magic numbers/strings (all constants extracted)
- **Exhaustive TypeScript** - no `any`, strict null checks
- All business logic unit testable (pure functions)
- Components purely presentational (max 1 useEffect)

### TypeScript Configuration
```json
{
  "strict": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true,
  "noImplicitReturns": true,
  "noUncheckedIndexedAccess": true,
  "exactOptionalPropertyTypes": true
}
```

## Getting Started

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0
- Supabase account
- Stripe account
- Twilio account (for SMS/OTP)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/bidwork.git
cd bidwork
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and fill in:
- Supabase credentials
- Stripe API keys
- Twilio credentials
- JWT secrets

4. Run database migrations:
```bash
# Connect to your Supabase project and run:
supabase/migrations/20260129_initial_schema.sql
supabase/migrations/20260129_rls_policies.sql
```

5. Start development server:
```bash
npm run dev
```

Visit `http://localhost:3000`

## Development Scripts

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking
npm test             # Run Vitest tests
npm run storybook    # Launch Storybook
```

## Key Features

### Real-Time Auction Engine
- Live bid updates via Supabase Realtime
- Countdown timer with visual urgency indicators
- One-tap bidding with confirmation
- Outbid notifications (push + in-app)
- Anti-sniping with auction extensions

### Trust & Safety
- Three-strike cancellation policy with permanent ban
- Identity anonymization until contract acceptance
- Content filtering for contact info in messages
- Pattern analysis for platform bypass attempts
- Verified certifications for workers

### Payment System
- Escrow-based protection for both parties
- Tier-based platform fees (decreasing with performance)
- Instant payouts (1% fee) or free weekly batches
- Stripe-powered payment processing
- Automatic fund release after 48-hour confirmation window

### Privacy Protection
- No names or photos until job acceptance
- Auto-generated display identifiers
- District-level location (exact address revealed post-acceptance)
- Zero contact info exchange outside platform

## Design System

### Color Palette
- **Primary**: Indigo (#6366F1) - Trust, professionalism
- **Secondary**: Violet (#8B5CF6) - Premium tier accents
- **Success**: Emerald (#10B981) - Confirmations, winning bids
- **Warning**: Amber (#F59E0B) - Auction ending, outbid alerts
- **Error**: Red (#EF4444) - Cancellations, errors

### Typography
- **Primary**: Inter / SF Pro Display
- **Monospace**: JetBrains Mono / SF Mono (prices, timers)

### Spacing Scale
Base unit: 4px (4, 8, 12, 16, 24, 32, 48, 64, 96)

## Testing

### Unit Tests
```bash
npm test
```

Tests for:
- Domain entities and value objects
- Use case business logic
- Utility functions
- Value object validation

### Integration Tests
Testing database interactions, API endpoints, and realtime subscriptions.

## Deployment

### Vercel (Recommended)
```bash
vercel deploy
```

### Environment Variables
Ensure all production environment variables are set in Vercel dashboard.

## Contributing

1. Follow Clean Architecture principles
2. Adhere to code quality standards (20-line functions, 200-line files)
3. Write unit tests for all business logic
4. Use conventional commits
5. Ensure TypeScript strict mode compliance

## License

Proprietary - All rights reserved

## Support

For questions or issues, please open an issue on GitHub.

---

**Built with precision, engineered for scale, designed for delight.**
