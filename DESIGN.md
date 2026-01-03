# Design Document

## 1. How did you ensure idempotency?

### Session Creation (POST /sessions)
- **Atomic Upsert Operation**: Used MongoDB's `findOneAndUpdate` with `upsert: true` option. This ensures that if a session with the same `sessionId` already exists, it returns the existing session without creating a duplicate. The operation is atomic at the database level, preventing race conditions.
- **Unique Index**: The `sessionId` field has a unique index in MongoDB, which prevents duplicate sessions even if concurrent requests attempt to create the same session.
- **Idempotent Behavior**: If a session already exists, the endpoint returns the existing session with its current state, making the operation idempotent.

### Event Creation (POST /sessions/:sessionId/events)
- **Pre-check for Existing Event**: Before creating a new event, the service checks if an event with the same `eventId` already exists for the session. If it exists, the existing event is returned.
- **Compound Unique Index**: A compound unique index on `{ sessionId: 1, eventId: 1 }` ensures that `eventId` is unique per session at the database level. This prevents duplicates even under concurrent requests.
- **Error Handling**: If a duplicate key error (11000) occurs due to a race condition, the service catches it and returns the existing event, ensuring idempotent behavior.

### Session Completion (POST /sessions/:sessionId/complete)
- **Status Check**: Before updating, the service checks if the session is already completed. If it is, it returns the session as-is without making any changes.
- **Idempotent Update**: Multiple calls to complete the same session will result in the same final state.

## 2. How does your design behave under concurrent requests?

### Session Creation
- **Atomic Operations**: MongoDB's `findOneAndUpdate` with `upsert: true` is atomic. Concurrent requests attempting to create the same session will:
  - One request succeeds in creating the session
  - Other concurrent requests will either update (if upsert logic allows) or return the existing session
  - The unique index on `sessionId` ensures no duplicates are created
  - All requests receive a valid session object

### Event Creation
- **Unique Constraint Protection**: The compound unique index `{ sessionId: 1, eventId: 1 }` prevents duplicate events at the database level.
- **Race Condition Handling**: 
  - If two concurrent requests try to create the same event:
    - The first request succeeds
    - The second request either:
      - Fails the pre-check (if it runs after the first completes) and returns the existing event, OR
      - Hits the unique constraint violation (11000 error) and the service catches it, then fetches and returns the existing event
  - Both requests receive the same event object, ensuring consistency

### Session Completion
- **Atomic Update**: The `findOneAndUpdate` operation is atomic. Concurrent completion requests will:
  - The first request sets status to `completed` and `endedAt` to current time
  - Subsequent requests will see the session is already completed and return it unchanged
  - All requests receive a consistent result

### General Concurrency Strategy
- **Database-Level Constraints**: Unique indexes provide the final line of defense against duplicates
- **Application-Level Checks**: Pre-checks reduce unnecessary database operations and provide early idempotency
- **Error Recovery**: Catch and handle constraint violations gracefully to maintain idempotency

## 3. What MongoDB indexes did you choose and why?

### ConversationSession Collection

1. **`sessionId` (unique, single field)**
   - **Purpose**: Primary lookup key for sessions
   - **Why**: Enables fast O(log n) lookups by sessionId, ensures uniqueness, and supports the upsert operations efficiently

2. **`status` (single field)**
   - **Purpose**: Filter sessions by status
   - **Why**: Common query pattern for finding active, completed, or failed sessions

3. **`language` (single field)**
   - **Purpose**: Filter sessions by language
   - **Why**: Useful for analytics and filtering sessions by language

4. **`{ status: 1, startedAt: -1 }` (compound)**
   - **Purpose**: Efficiently query sessions by status, ordered by start time
   - **Why**: Common pattern for dashboards and monitoring (e.g., "show me all active sessions ordered by when they started")

### ConversationEvent Collection

1. **`sessionId` (single field)**
   - **Purpose**: Primary lookup key for finding all events in a session
   - **Why**: Most common query pattern - fetch all events for a session

2. **`timestamp` (single field)**
   - **Purpose**: Order events by time
   - **Why**: Events are returned ordered by timestamp, and this index supports efficient sorting

3. **`{ sessionId: 1, eventId: 1 }` (compound, unique)**
   - **Purpose**: Ensure eventId uniqueness per session and enable fast lookups
   - **Why**: 
     - Prevents duplicate events (idempotency requirement)
     - Enables O(log n) lookup when checking if an event exists
     - Critical for concurrent request handling

4. **`{ sessionId: 1, timestamp: 1 }` (compound)**
   - **Purpose**: Efficiently query and sort events by session and time
   - **Why**: 
     - Supports the paginated event retrieval query
     - MongoDB can use this index for both filtering (sessionId) and sorting (timestamp)
     - More efficient than separate indexes for this common query pattern

### Index Strategy Rationale
- **Coverage**: Indexes cover all common query patterns
- **Write Performance**: Balanced number of indexes to avoid excessive write overhead
- **Query Performance**: Compound indexes support multi-field queries efficiently
- **Uniqueness**: Unique indexes enforce data integrity and idempotency

## 4. How would you scale this system for millions of sessions per day?

### Database Scaling

1. **MongoDB Sharding**
   - **Shard Key**: Use `sessionId` as the shard key
   - **Why**: Sessions are independent units, and most queries are by sessionId. This ensures:
     - Even distribution of data across shards
     - Queries for a specific session hit a single shard (efficient)
     - Session and event data for the same session stay together

2. **Read Replicas**
   - Deploy read replicas for GET operations
   - Route read-heavy workloads (e.g., analytics, dashboards) to replicas
   - Keep writes on primary shards

3. **Connection Pooling**
   - Configure appropriate connection pool sizes
   - Use connection string options to manage pool size per instance

### Application Scaling

1. **Horizontal Scaling**
   - Stateless application design allows multiple instances
   - Use load balancer (e.g., nginx, AWS ALB) to distribute traffic
   - No shared state between instances

2. **Caching Layer**
   - **Redis Cache**: Cache frequently accessed sessions
   - **Cache Strategy**: 
     - Cache session metadata (not events, as they change frequently)
     - TTL based on session activity
     - Invalidate on session completion
   - **Benefits**: Reduces database load for hot sessions

3. **Event Batching**
   - For high-volume event ingestion, consider batching events
   - Use bulk write operations for multiple events
   - Implement client-side batching if needed

### Architecture Enhancements

1. **Event Streaming** (if events become very high volume)
   - Consider moving to event streaming (Kafka, AWS Kinesis) for event ingestion
   - Separate write path (events) from read path (session queries)
   - Async processing of events into MongoDB

2. **Time-Series Optimization**
   - If events are primarily append-only, consider MongoDB Time-Series collections
   - Better compression and query performance for time-ordered data

3. **Data Archival**
   - Archive old completed sessions to cold storage
   - Keep recent sessions (e.g., last 90 days) in hot storage
   - Implement tiered storage strategy

4. **Monitoring and Observability**
   - Add comprehensive metrics (request rate, latency, error rates)
   - Database query performance monitoring
   - Alert on slow queries or high error rates
   - Track index usage and optimize as needed

### Operational Considerations

1. **Database Maintenance**
   - Regular index maintenance and optimization
   - Monitor index usage and remove unused indexes
   - Regular backup and disaster recovery testing

2. **Rate Limiting**
   - Implement rate limiting per client/IP
   - Protect against abuse and ensure fair resource usage

3. **Circuit Breakers**
   - Implement circuit breakers for database connections
   - Graceful degradation if database is overwhelmed

## 5. What did you intentionally keep out of scope, and why?

### Authentication & Authorization
- **Why**: Explicitly stated as "No authentication required" in constraints
- **Impact**: Service is open and assumes trust in the network/environment
- **Future Consideration**: Would add JWT or API key authentication in production

### Background Jobs & Queues
- **Why**: Explicitly stated as "No background jobs or queues" in constraints
- **Impact**: All operations are synchronous
- **Future Consideration**: Would add queues for:
  - Event processing/analytics
  - Session cleanup/archival
  - Notification delivery

### External Services
- **Why**: Explicitly stated as "No external services" in constraints
- **Impact**: Self-contained service with no dependencies on external APIs
- **Future Consideration**: Could integrate with:
  - Analytics services
  - Notification services
  - Transcription services

### Additional Features Kept Out

1. **Session Updates** (beyond completion)
   - Only supports creating and completing sessions
   - No update endpoint for changing status, language, or metadata after creation
   - **Why**: Keep it simple, focus on core requirements

2. **Event Updates/Deletion**
   - Events are immutable once created
   - No update or delete endpoints
   - **Why**: Matches requirement that "Events are immutable"

3. **Bulk Operations**
   - No bulk session creation or bulk event creation endpoints
   - **Why**: Keep API simple, can be added later if needed

4. **Search/Filtering**
   - No endpoints to search sessions by criteria (status, language, date range)
   - No full-text search
   - **Why**: Not in requirements, keep scope focused

5. **Webhooks/Notifications**
   - No webhook system for session state changes
   - **Why**: Not in requirements, adds complexity

6. **Analytics Endpoints**
   - No aggregation endpoints (e.g., session count, average duration)
   - **Why**: Not in requirements, can be added as separate service

7. **Soft Deletes**
   - No deletion endpoints
   - **Why**: Not in requirements, data retention policy not specified

8. **Validation Beyond Basics**
   - Basic DTO validation only
   - No complex business rule validation
   - **Why**: Keep it simple, focus on core functionality

### Design Philosophy
The solution prioritizes:
- **Correctness**: Idempotency and concurrency safety
- **Simplicity**: Clear, maintainable code structure
- **Core Requirements**: Only what's explicitly requested
- **Extensibility**: Structure allows easy addition of features later

