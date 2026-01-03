import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ConversationSession,
  ConversationSessionDocument,
  SessionStatus,
} from '../schemas/conversation-session.schema';

@Injectable()
export class SessionRepository {
  constructor(
    @InjectModel(ConversationSession.name)
    private sessionModel: Model<ConversationSessionDocument>,
  ) {}

  async findById(
    sessionId: string,
  ): Promise<ConversationSessionDocument | null> {
    return this.sessionModel.findOne({ sessionId }).exec();
  }

  async create(
    sessionData: Partial<ConversationSession>,
  ): Promise<ConversationSessionDocument> {
    const session = new this.sessionModel(sessionData);
    return session.save();
  }

  async findByIdAndUpdate(
    sessionId: string,
    updateData: Partial<ConversationSession>,
  ): Promise<ConversationSessionDocument | null> {
    return this.sessionModel
      .findOneAndUpdate({ sessionId }, updateData, { new: true })
      .exec();
  }

  async findOneAndUpdate(
    filter: { sessionId: string },
    update: Partial<ConversationSession> | any,
    options: { upsert: boolean; new: boolean },
  ): Promise<ConversationSessionDocument> {
    return this.sessionModel.findOneAndUpdate(filter, update, options).exec();
  }

  async completeSession(
    sessionId: string,
  ): Promise<ConversationSessionDocument | null> {
    return this.sessionModel
      .findOneAndUpdate(
        { sessionId },
        {
          status: SessionStatus.COMPLETED,
          endedAt: new Date(),
        },
        { new: true },
      )
      .exec();
  }
}
