import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { Permission, PermissionGuard } from '../auth/permission.guard.js';
import { parseLanguageQuery } from './article.input.js';
import { ArticlesService } from './articles.service.js';

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articles: ArticlesService) {}

  @Get('published')
  listPublished() {
    return this.articles.listPublished();
  }

  @Get('published/:id')
  getPublished(@Param('id') id: string) {
    return this.articles.getPublished(id);
  }

  @Get('published/:id/file')
  publishedFile(
    @Param('id') id: string,
    @Query('language') language?: string,
  ) {
    return this.articles.publishedFile(id, parseLanguageQuery(language));
  }

  @Get('published/:id/cover')
  publishedCover(@Param('id') id: string) {
    return this.articles.publishedCover(id);
  }

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  list() {
    return this.articles.list();
  }

  @Get(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  get(@Param('id') id: string) {
    return this.articles.get(id);
  }

  @Post()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  create(@Body() body: unknown) {
    return this.articles.create(body);
  }

  @Post('publish')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  publishNew(@Body() body: unknown) {
    return this.articles.publishNew(body);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  update(@Param('id') id: string, @Body() body: unknown) {
    return this.articles.update(id, body);
  }

  @Post(':id/publish')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  publish(@Param('id') id: string, @Body() body: unknown) {
    return this.articles.publish(id, body);
  }

  @Post(':id/unpublish')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  unpublish(@Param('id') id: string, @Body() body: unknown) {
    return this.articles.unpublish(id, body);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('content')
  remove(@Param('id') id: string) {
    return this.articles.remove(id);
  }
}
