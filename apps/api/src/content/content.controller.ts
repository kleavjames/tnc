import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { Permission, PermissionGuard } from '../auth/permission.guard.js';
import { ContentService } from './content.service.js';

@Controller('content')
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get('public')
  getPublic() {
    return this.content.getPublic();
  }

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  get() {
    return this.content.get();
  }

  @Patch()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  update(@Body() body: unknown) {
    return this.content.update(body);
  }
}
