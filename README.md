# Voice Agent Backend Service

A NestJS backend service for managing conversation sessions and events in a Voice AI platform.

## Features

- **Session Management**: Create, retrieve, and complete conversation sessions
- **Event Management**: Add events to sessions with idempotency guarantees
- **Idempotent Operations**: All write operations are idempotent and safe under concurrent requests
- **Pagination**: Efficient pagination for session events
- **MongoDB Integration**: Optimized MongoDB schemas with proper indexing

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (v5.0 or higher)
- npm or yarn

## Installation

1. Install dependencies:

```bash
npm install
```

2. Set up MongoDB:
   - Ensure MongoDB is running on `localhost:27017` (default)
   - Or set `MONGODB_URI` environment variable

## Running the Application

### Development

```bash
npm run start:dev
```

### Production

```bash
npm run build
npm run start:prod
```

The application will start on `http://localhost:3000`

**Base URL:** `http://localhost:3000/api/v1`

## API Endpoints

All endpoints are prefixed with `/api/v1`

### 1. Create or Upsert Session

```http
POST /api/v1/sessions
Content-Type: application/json

{
  "sessionId": "session-123",
  "language": "en",
  "status": "initiated",
  "metadata": { "key": "value" }
}
```

**Response**: Returns the session object (created or existing)

### 2. Add Event to Session

```http
POST /api/v1/sessions/:sessionId/events
Content-Type: application/json

{
  "eventId": "event-456",
  "type": "user_speech",
  "payload": { "text": "Hello" },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

**Response**: Returns the created event object

### 3. Get Session with Events

```http
GET /api/v1/sessions/:sessionId?page=1&limit=50
```

**Response**: Returns session details with paginated events

### 4. Complete Session

```http
POST /api/v1/sessions/:sessionId/complete
```

**Response**: Returns the completed session object

## API Testing

For detailed API testing guide with all payload examples, see [API_TESTING.md](./API_TESTING.md)

## Project Structure

```
src/
├── main.ts                    # Application entry point
├── app.module.ts              # Root module
├── sessions/
│   ├── schemas/              # Mongoose schemas
│   │   ├── conversation-session.schema.ts
│   │   └── conversation-event.schema.ts
│   ├── dto/                  # Data Transfer Objects
│   │   ├── create-session.dto.ts
│   │   ├── create-event.dto.ts
│   │   └── get-session-query.dto.ts
│   ├── repositories/         # Data access layer
│   │   ├── session.repository.ts
│   │   └── event.repository.ts
│   ├── sessions.controller.ts # API controllers
│   ├── sessions.service.ts    # Business logic
│   └── sessions.module.ts     # Feature module
└── common/                   # Shared utilities
    ├── filters/
    └── exceptions/
```

## Design Decisions

See [DESIGN.md](./DESIGN.md) for detailed answers to:

- Idempotency implementation
- Concurrent request handling
- MongoDB indexing strategy
- Scaling considerations
- Out-of-scope decisions

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Environment Variables

- `MONGODB_URI`: MongoDB connection string (default: `mongodb://localhost:27017/voiceagent`)

## License

UNLICENSED
