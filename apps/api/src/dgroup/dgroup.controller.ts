import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { DgroupService } from './dgroup.service.js';
import { CreateDgroupDto } from './dto/create-dgroup.dto.js';
import { UpdateDgroupDto } from './dto/update-dgroup.dto.js';

@Controller('dgroup')
export class DgroupController {
  constructor(private readonly dgroupService: DgroupService) {}

  @Post()
  create(@Body() createDgroupDto: CreateDgroupDto) {
    return this.dgroupService.create(createDgroupDto);
  }

  @Get()
  findAll() {
    return this.dgroupService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dgroupService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDgroupDto: UpdateDgroupDto) {
    return this.dgroupService.update(+id, updateDgroupDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.dgroupService.remove(+id);
  }
}
