import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type AuthedRequest } from '../auth/auth.guard.js';
import { PushService } from './push.service.js';

@Controller('push')
@UseGuards(AuthGuard)
export class PushController {
  constructor(private readonly push: PushService) {}

  @Get('config')
  config(@Req() request: AuthedRequest) {
    this.requireUser(request);
    return this.push.config();
  }

  @Post('subscribe')
  subscribe(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.push.subscribe(this.requireUser(request), body);
  }

  @Delete('subscribe')
  unsubscribe(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.push.unsubscribe(this.requireUser(request), body);
  }

  @Post('test')
  sendTest(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.push.sendTest(this.requireUser(request), body);
  }

  private requireUser(request: AuthedRequest): string {
    const userId = request.session?.user.id;
    if (!userId) {
      throw new UnauthorizedException();
    }
    return userId;
  }
}
