import { Test, TestingModule } from '@nestjs/testing';
import { DgroupController } from './dgroup.controller.js';
import { DgroupService } from './dgroup.service.js';

describe('DgroupController', () => {
  let controller: DgroupController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DgroupController],
      providers: [DgroupService],
    }).compile();

    controller = module.get<DgroupController>(DgroupController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
