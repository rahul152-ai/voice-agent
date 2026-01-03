import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateEventDto } from './dto/create-event.dto';
import { GetSessionQueryDto } from './dto/get-session-query.dto';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createOrUpsertSession(@Body() createSessionDto: CreateSessionDto) {
    return this.sessionsService.createOrUpsertSession(createSessionDto);
  }

  @Post(':sessionId/events')
  @HttpCode(HttpStatus.CREATED)
  async addEventToSession(
    @Param('sessionId') sessionId: string,
    @Body() createEventDto: CreateEventDto,
  ) {
    return this.sessionsService.addEventToSession(sessionId, createEventDto);
  }

  @Get(':sessionId')
  async getSessionWithEvents(
    @Param('sessionId') sessionId: string,
    @Query() query: GetSessionQueryDto,
  ) {
    return this.sessionsService.getSessionWithEvents(
      sessionId,
      query.page,
      query.limit,
    );
  }

  @Post(':sessionId/complete')
  @HttpCode(HttpStatus.OK)
  async completeSession(@Param('sessionId') sessionId: string) {
    return this.sessionsService.completeSession(sessionId);
  }
}
