import { Injectable } from '@nestjs/common';
import { CreateDgroupDto } from './dto/create-dgroup.dto.js';
import { UpdateDgroupDto } from './dto/update-dgroup.dto.js';

@Injectable()
export class DgroupService {
  create(createDgroupDto: CreateDgroupDto) {
    return 'This action adds a new dgroup';
  }

  findAll() {
    return `This action returns all dgroup`;
  }

  findOne(id: number) {
    return `This action returns a #${id} dgroup`;
  }

  update(id: number, updateDgroupDto: UpdateDgroupDto) {
    return `This action updates a #${id} dgroup`;
  }

  remove(id: number) {
    return `This action removes a #${id} dgroup`;
  }
}
