# ROBOKOP Backend

A Node.js/Express backend service for ROBOKOP, featuring OAuth authentication, PostgreSQL database with Prisma ORM, and drug-disease exploration data.

## Features

- **Authentication**
  - OAuth 2.0 (Google & GitHub)
  - WebAuthn/Passkey support
  - Magic link authentication
  - JWT token validation
- **Database**: PostgreSQL with Prisma ORM
- **Drug-Disease Exploration**: 756k+ drug-disease pair records for research
- **API Documentation**: Swagger/OpenAPI
- **User Management**: Roles (user, premium, admin)

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd backend
npm install
```

### 2. Environment Setup

Create a `.env` file:

```env
# Server
PORT=3000
SESSION_SECRET=your_session_secret_here

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/robokopdb
SHADOW_DATABASE_URL=postgresql://username:password@localhost:5432/robokopdb_shadow

# CORS
CORS_ORIGIN=http://localhost:5173

# OAuth (see OAuth Setup section below)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

# Explore Data (for seeding - optional)
EXPLORE_DATA_URL=https://your-storage-url/drug-disease-pairs.json.gz
```

### 3. Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Seed explore data (drug-disease pairs)
npm run explore:seed -- --url=<DATA_URL>
# Or if EXPLORE_DATA_URL is set in .env:
npm run explore:seed
```

### 4. Run the Server

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## Available Scripts

| Script                   | Description                                 |
| ------------------------ | ------------------------------------------- |
| `npm run dev`            | Start development server with hot reload    |
| `npm run build`          | Build TypeScript to JavaScript              |
| `npm start`              | Start production server                     |
| `npm run lint`           | Run ESLint                                  |
| `npm run lint:fix`       | Fix ESLint errors                           |
| `npm run db:migrate`     | Run Prisma migrations (dev)                 |
| `npm run db:generate`    | Generate Prisma client                      |
| `npm run explore:seed`   | Seed drug-disease data from URL             |
| `npm run explore:export` | Export drug-disease data to compressed file |
| `npm run setup`          | Full setup (install, generate, migrate)     |

## Database Schema

The application uses the following main models:

- **User**: User accounts with roles (user, premium, admin)
- **SavedQuery**: User's saved queries
- **ShareQuery**: Shared queries with expiration
- **WebAuthnCredential**: Passkey credentials
- **DrugDiseasePair**: 756k+ drug-disease exploration records

## Drug-Disease Exploration Data

The backend includes a large dataset of drug-disease pairs for research exploration.

### For New Developers

Seed the database with exploration data:

```bash
# From a URL
npm run explore:seed -- --url=https://example.com/drug-disease-pairs.json.gz

# From a local file
npm run explore:seed -- --file=./data/drug-disease-pairs.json.gz
```

### For Maintainers

Export data for distribution:

```bash
npm run explore:export
# Creates: data/drug-disease-pairs.json.gz (~21MB compressed)
```

Upload the exported file to cloud storage (Supabase Storage, S3, etc.) and share the URL.

## OAuth Setup

### Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create/select a project → "APIs & Services" → "Credentials"
3. Create OAuth client ID (Web application)
4. Add callback URL: `http://localhost:3000/api/auth/google/callback`
5. Copy Client ID and Secret to `.env`

### GitHub OAuth

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. New OAuth App
3. Set callback URL: `http://localhost:3000/api/auth/github/callback`
4. Copy Client ID and Secret to `.env`

## API Endpoints

Access Swagger docs at: `http://localhost:3000/api-docs`

### Authentication

- `GET /api/auth/google` - Google OAuth
- `GET /api/auth/github` - GitHub OAuth
- `POST /api/auth/validate-token` - Validate JWT

### Passkeys

- `POST /api/passkey/register/start` - Start passkey registration
- `POST /api/passkey/register/finish` - Complete registration
- `POST /api/passkey/login/start` - Start passkey login
- `POST /api/passkey/login/finish` - Complete login

### Queries

- `GET /api/query` - Get user's saved queries
- `POST /api/query` - Save a query
- `DELETE /api/query/:id` - Delete a query

### Admin

- `GET /api/admin/users` - List all users
- `PATCH /api/admin/users/:id` - Update user role/status

## Docker

```bash
# Build and start
docker compose build
docker compose up -d

# Run migrations
docker compose exec app npx prisma migrate deploy

# Open Prisma Studio
docker compose exec app npx prisma studio
```

## Project Structure

```
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── migrations/        # Database migrations
├── scripts/
│   ├── migrate-explore-db.ts   # SQLite → PostgreSQL migration
│   ├── export-explore-data.ts  # Export data for distribution
│   └── seed-explore-data.ts    # Seed data from URL/file
├── src/
│   ├── auth/              # Passport configuration
│   ├── config/            # App configuration
│   ├── constants/         # Constants (prompts, roles)
│   ├── controllers/       # Route controllers
│   ├── cron/              # Scheduled jobs
│   ├── emails/            # Email templates (React Email)
│   ├── explore/           # Drug-disease exploration
│   ├── middleware/        # Express middleware
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   ├── types/             # TypeScript types
│   ├── utils/             # Utilities
│   └── server.ts          # App entry point
└── package.json
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.
