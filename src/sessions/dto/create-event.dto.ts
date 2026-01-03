import {
  IsString,
  IsEnum,
  IsObject,
  IsOptional,
  IsDate,
} from 'class-validator';
import { EventType } from '../schemas/conversation-event.schema';
import { Type } from 'class-transformer';

export class CreateEventDto {
  @IsString()
  eventId: string;

  @IsEnum(EventType)
  type: EventType;

  @IsObject()
  payload: Record<string, any>;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  timestamp?: Date;
}
