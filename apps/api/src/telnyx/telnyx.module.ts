import { Module } from '@nestjs/common';
import { TelnyxService } from './telnyx.service.js';

@Module({
  providers: [TelnyxService],
  exports: [TelnyxService],
})
export class TelnyxModule {}
