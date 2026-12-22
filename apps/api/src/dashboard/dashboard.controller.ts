import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import {
  BranchScope,
  Permission,
  PermissionGuard,
} from '../auth/permission.guard.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
@UseGuards(AuthGuard, PermissionGuard)
@Permission('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('stats')
  stats(@BranchScope() scope: string | undefined) {
    return this.dashboard.stats(scope);
  }
}
