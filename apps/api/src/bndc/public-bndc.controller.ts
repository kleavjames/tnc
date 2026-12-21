import { Controller, Get } from '@nestjs/common';
import { BndcService } from './bndc.service.js';

/** Unauthenticated slot count used by the public BNDC site. */
@Controller('bndc')
export class PublicBndcController {
  constructor(private readonly bndc: BndcService) {}

  @Get('slots')
  slots() {
    return this.bndc.slots();
  }
}
