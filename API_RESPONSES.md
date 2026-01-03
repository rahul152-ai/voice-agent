# API Response Format

All API responses now include a consistent format with success status and messages.

## Success Response Format

All successful responses follow this structure:

```json
{
  "success": true,
  "message": "Operation message",
  "data": {
    // Response data here
  }
}
```

## Error Response Format

All error responses follow this structure:

```json
{
  "success": false,
  "statusCode": 404,
  "message": "Error message",
  "errors": [ /* validation errors if applicable */ ],
  "timestamp": "2026-01-03T12:00:00.000Z",
  "path": "/api/v1/sessions/invalid-id"
}
```

---

## Example Responses

### 1. Create Session - Success

**Request:**
```http
POST /api/v1/sessions
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Session created successfully",
  "data": {
    "sessionId": "session-123",
    "status": "initiated",
    "language": "en",
    "startedAt": "2026-01-03T12:00:00.000Z",
    "endedAt": null,
    "metadata": {
      "userId": "user-456"
    }
  }
}
```

### 2. Add Event - Success

**Request:**
```http
POST /api/v1/sessions/session-123/events
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Event added successfully",
  "data": {
    "eventId": "event-789",
    "sessionId": "session-123",
    "type": "user_speech",
    "payload": {
      "text": "Hello"
    },
    "timestamp": "2026-01-03T12:00:05.000Z"
  }
}
```

### 3. Get Session - Success

**Request:**
```http
GET /api/v1/sessions/session-123
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Session retrieved successfully",
  "data": {
    "session": {
      "sessionId": "session-123",
      "status": "active",
      "language": "en",
      "startedAt": "2026-01-03T12:00:00.000Z",
      "endedAt": null,
      "metadata": {}
    },
    "events": [
      {
        "eventId": "event-789",
        "sessionId": "session-123",
        "type": "user_speech",
        "payload": {
          "text": "Hello"
        },
        "timestamp": "2026-01-03T12:00:05.000Z"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 50,
      "totalPages": 1
    }
  }
}
```

### 4. Complete Session - Success

**Request:**
```http
POST /api/v1/sessions/session-123/complete
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Session completed successfully",
  "data": {
    "sessionId": "session-123",
    "status": "completed",
    "language": "en",
    "startedAt": "2026-01-03T12:00:00.000Z",
    "endedAt": "2026-01-03T12:05:30.000Z",
    "metadata": {}
  }
}
```

---

## Error Responses

### 404 Not Found

**Response:**
```json
{
  "success": false,
  "statusCode": 404,
  "message": "Session with ID session-999 not found",
  "timestamp": "2026-01-03T12:00:00.000Z",
  "path": "/api/v1/sessions/session-999"
}
```

### 400 Bad Request (Validation Error)

**Response:**
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    "sessionId must be a string",
    "language must be a string"
  ],
  "timestamp": "2026-01-03T12:00:00.000Z",
  "path": "/api/v1/sessions"
}
```

### 409 Conflict (Duplicate Event)

**Response:**
```json
{
  "success": false,
  "statusCode": 409,
  "message": "Failed to create event: E11000 duplicate key error",
  "timestamp": "2026-01-03T12:00:00.000Z",
  "path": "/api/v1/sessions/session-123/events"
}
```

### 500 Internal Server Error

**Response:**
```json
{
  "success": false,
  "statusCode": 500,
  "message": "Internal server error",
  "timestamp": "2026-01-03T12:00:00.000Z",
  "path": "/api/v1/sessions"
}
```

---

## Benefits

1. **Consistent Format**: All responses follow the same structure
2. **Clear Messages**: Every response includes a descriptive message
3. **Easy Error Handling**: Error responses include success flag and detailed error information
4. **Better UX**: Frontend can easily check `success` flag and display appropriate messages

