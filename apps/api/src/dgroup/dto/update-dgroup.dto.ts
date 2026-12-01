import { PartialType } from '@nestjs/mapped-types';
import { CreateDgroupDto } from './create-dgroup.dto.js';

export class UpdateDgroupDto extends PartialType(CreateDgroupDto) {}
