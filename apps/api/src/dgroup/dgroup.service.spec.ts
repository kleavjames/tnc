import { Test, TestingModule } from '@nestjs/testing';
import { DgroupService } from './dgroup.service.js';

describe('DgroupService', () => {
  let service: DgroupService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DgroupService],
    }).compile();

    service = module.get<DgroupService>(DgroupService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
