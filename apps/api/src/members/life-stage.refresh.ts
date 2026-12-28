import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { LifeStage } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LIFE_STAGE_TIME_ZONE, lifeStageFor } from './life-stage.js';

/** Moves members to their next life stage as they get older. */
@Injectable()
export class LifeStageRefresh {
  private readonly logger = new Logger(LifeStageRefresh.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Midnight on the 1st of every month. */
  @Cron('0 0 1 * *', { timeZone: LIFE_STAGE_TIME_ZONE })
  async run(): Promise<void> {
    try {
      const count = await this.refresh();
      this.logger.log(`Updated the life stage of ${count} members`);
    } catch (error) {
      this.logger.error('Failed to refresh life stages', error);
    }
  }

  /** Returns how many members changed. */
  async refresh(now: Date = new Date()): Promise<number> {
    const members = await this.prisma.member.findMany({
      select: { id: true, birthdate: true, civilStatus: true, lifeStage: true },
    });

    const changed = new Map<LifeStage, string[]>();
    for (const member of members) {
      const next = lifeStageFor(member.birthdate, member.civilStatus, now);
      if (next !== member.lifeStage) {
        changed.set(next, [...(changed.get(next) ?? []), member.id]);
      }
    }

    let count = 0;
    for (const [lifeStage, ids] of changed) {
      const updated = await this.prisma.member.updateMany({
        where: { id: { in: ids } },
        data: { lifeStage },
      });
      count += updated.count;
    }
    return count;
  }
}
