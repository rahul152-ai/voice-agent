import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ConversationSessionDocument = ConversationSession & Document;

export enum SessionStatus {
  INITIATED = 'initiated',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Schema({
  timestamps: false,
  collection: 'conversation_sessions',
})
export class ConversationSession {
  @Prop({ required: true, unique: true, index: true })
  sessionId: string;

  @Prop({
    required: true,
    enum: SessionStatus,
    default: SessionStatus.INITIATED,
    index: true,
  })
  status: SessionStatus;

  @Prop({ required: true, index: true })
  language: string;

  @Prop({ required: true, default: Date.now })
  startedAt: Date;

  @Prop({ required: false, default: null })
  endedAt: Date | null;

  @Prop({ type: Object, required: false })
  metadata?: Record<string, any>;
}

export const ConversationSessionSchema =
  SchemaFactory.createForClass(ConversationSession);

// Compound index for querying sessions by status and startedAt
ConversationSessionSchema.index({ status: 1, startedAt: -1 });
