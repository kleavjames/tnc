import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { BndcService } from './bndc.service.js';

@Controller('bndc')
@UseGuards(AuthGuard)
export class BndcController {
  constructor(private readonly bndc: BndcService) {}

  @Get('registrations')
  list() {
    return this.bndc.list();
  }

  @Get('available-members')
  availableMembers(@Query('search') search?: string) {
    return this.bndc.availableMembers(search);
  }

  @Post('registrations')
  confirm(@Body() body: unknown) {
    return this.bndc.confirm(body);
  }

  @Delete('registrations/:memberId')
  remove(@Param('memberId') memberId: string) {
    return this.bndc.remove(memberId);
  }
}
