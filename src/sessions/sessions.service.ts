import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { SessionRepository } from './repositories/session.repository';
import { EventRepository } from './repositories/event.repository';
import {
  ConversationSession,
  SessionStatus,
} from './schemas/conversation-session.schema';
import { ConversationEvent } from './schemas/conversation-event.schema';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class SessionsService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly eventRepository: EventRepository,
  ) {}

  async createOrUpsertSession(
    createSessionDto: CreateSessionDto,
  ): Promise<ConversationSession> {
    const { sessionId, language, status, metadata } = createSessionDto;

    // Use findOneAndUpdate with upsert and $setOnInsert for atomic operation
    // $setOnInsert ensures values are only set when creating, not when updating
    // This ensures idempotency: if session exists, return it unchanged
    const session = await this.sessionRepository.findOneAndUpdate(
      { sessionId },
      {
        $setOnInsert: {
          sessionId,
          language,
          status: status || SessionStatus.INITIATED,
          startedAt: new Date(),
          metadata: metadata || {},
        },
      },
      {
        upsert: true,
        new: true,
      },
    );

    // If session already existed, return it as-is (idempotent behavior)
    // If it was just created, return the new session
    return session.toObject();
  }

  async addEventToSession(
    sessionId: string,
    createEventDto: CreateEventDto,
  ): Promise<ConversationEvent> {
    // First, verify session exists
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    const { eventId, type, payload, timestamp } = createEventDto;

    // Check if event already exists (idempotency check)
    const existingEvent = await this.eventRepository.findById(
      sessionId,
      eventId,
    );
    if (existingEvent) {
      // Return existing event for idempotency
      return existingEvent.toObject();
    }

    try {
      // Create new event
      const event = await this.eventRepository.create({
        sessionId,
        eventId,
        type,
        payload,
        timestamp: timestamp || new Date(),
      });

      return event.toObject();
    } catch (error: any) {
      // Handle duplicate key error (race condition)
      if (error.code === 11000) {
        // Event was created by concurrent request, fetch and return it
        const existingEvent = await this.eventRepository.findById(
          sessionId,
          eventId,
        );
        if (existingEvent) {
          return existingEvent.toObject();
        }
      }
      throw new ConflictException(`Failed to create event: ${error.message}`);
    }
  }

  async getSessionWithEvents(
    sessionId: string,
    page: number = 1,
    limit: number = 50,
  ): Promise<{
    session: ConversationSession;
    events: ConversationEvent[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    const { events, total } = await this.eventRepository.findBySessionId(
      sessionId,
      page,
      limit,
    );

    return {
      session: session.toObject(),
      events: events.map((e) => e.toObject()),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async completeSession(sessionId: string): Promise<ConversationSession> {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    // Idempotent: if already completed, return as-is
    if (session.status === SessionStatus.COMPLETED) {
      return session.toObject();
    }

    const completedSession =
      await this.sessionRepository.completeSession(sessionId);

    if (!completedSession) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    return completedSession.toObject();
  }
}
