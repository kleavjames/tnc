import { Module } from '@nestjs/common';
import { DgroupService } from './dgroup.service.js';
import { DgroupController } from './dgroup.controller.js';

@Module({
  controllers: [DgroupController],
  providers: [DgroupService],
})
export class DgroupModule {}
