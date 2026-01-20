# Node.js-Commerce

> **Node Stripe API** - Production-ready Backend API for commerce applications with Stripe payment integration.

---

**Node.js-Commerce** is a robust REST API service built with Node.js, Express, and TypeScript. It features full integration with Stripe for payments, Prisma for database ORM, and enterprise-grade security practices.

## 🏗 Architecture

- **API Layer** : Express.js with Rate Limiting and Helmet security.
- **Database**  : PostgreSQL handled via Prisma ORM.
- **Payments**  : Stripe Payment Intents API.
- **Auth**      : JWT-based authentication.

## 🛠 Tech Stack

- **Runtime**   : Node.js 20+
- **Framework** : Express.js 4.x
- **ORM**       : Prisma
- **Payments**  : Stripe SDK
- **Language**  : TypeScript

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL
- Stripe Account

### Setup
```bash
# Install dependencies
npm install

# Setup Env
cp .env.example .env

# Database Migration
npm run db:migrate
```

### Run Server
```bash
npm run dev
# Server starts on configured port (default 3000)
```

## 🧪 Testing

```bash
npm run test
```

## 📄 License
MIT
