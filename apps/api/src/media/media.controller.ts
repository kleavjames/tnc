import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { Permission, PermissionGuard } from '../auth/permission.guard.js';
import { MediaService } from './media.service.js';

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  /** Backs the shareable website link, so it needs no login. */
  @Get('public/:id/file')
  publicFile(@Param('id') id: string) {
    return this.media.download(id);
  }

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  list() {
    return this.media.list();
  }

  @Post('uploads')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  createUpload(
    @Body() body: { filename?: unknown; contentType?: unknown } | undefined,
  ) {
    return this.media.createUpload(
      typeof body?.filename === 'string' ? body.filename : '',
      typeof body?.contentType === 'string' ? body.contentType : '',
    );
  }

  @Post()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  create(@Body() body: unknown) {
    return this.media.create(body);
  }

  @Get(':id/download')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  download(@Param('id') id: string) {
    return this.media.download(id);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  remove(@Param('id') id: string) {
    return this.media.remove(id);
  }
}
