# Node.js Stripe Backend Boilerplate

A production-ready Node.js backend with Stripe payment integration, built with TypeScript, Express.js, and Prisma ORM.

## Features

- 🔐 **JWT Authentication** - Secure token-based authentication
- 💳 **Stripe Integration** - Subscriptions, one-time payments, billing portal
- 🗄️ **Prisma ORM** - Type-safe database access with PostgreSQL
- ✅ **Zod Validation** - Runtime schema validation
- 🛡️ **Security** - Helmet, CORS, rate limiting
- 📝 **Structured Logging** - Pino logger with pretty printing
- 🐳 **Docker Ready** - Dockerfile and docker-compose included
- 📦 **TypeScript** - Full type safety

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL (or use Docker)
- Stripe account with test API keys

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Start Database

```bash
docker-compose up -d postgres
```

### 4. Run Migrations

```bash
npm run db:migrate
```

### 5. Start Development Server

```bash
npm run dev
```

Server runs at `http://localhost:3000`

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| PATCH | `/api/auth/profile` | Update profile |
| POST | `/api/auth/change-password` | Change password |

### Payments

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/payments/checkout` | Create checkout session |
| POST | `/api/payments/one-time` | Create payment intent |
| POST | `/api/payments/portal` | Get billing portal URL |
| GET | `/api/payments/subscriptions` | List subscriptions |
| DELETE | `/api/payments/subscriptions/:id` | Cancel subscription |
| GET | `/api/payments/history` | Payment history |

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhooks/stripe` | Stripe webhook handler |

## Stripe Testing

### Test Cards

| Number | Description |
|--------|-------------|
| 4242 4242 4242 4242 | Successful payment |
| 4000 0000 0000 9995 | Declined payment |
| 4000 0025 0000 3155 | Requires 3D Secure |

### Test Webhooks Locally

```bash
# Install Stripe CLI
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

## Project Structure

```
src/
├── config/           # Configuration files
├── controllers/      # Route controllers
├── middleware/       # Express middleware
├── routes/           # API routes
├── services/         # Business logic
├── schemas/          # Zod validation schemas
├── types/            # TypeScript types
├── utils/            # Utility functions
├── app.ts            # Express app setup
└── server.ts         # Server entry point
```

## Scripts

```bash
npm run dev          # Development server
npm run build        # Build for production
npm run start        # Start production server
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio
npm run lint         # Run ESLint
npm run format       # Format with Prettier
```

## Production Deployment

### Build and Run

```bash
npm run build
npm run start
```

### Docker

```bash
# Build and run with Docker Compose
docker-compose --profile production up -d
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET` | JWT signing secret (32+ chars) | Yes |
| `STRIPE_SECRET_KEY` | Stripe secret key | Yes |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key | Yes |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret | Yes |
| `FRONTEND_URL` | Frontend URL for CORS | No |

## License

MIT
