import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard } from '../auth/auth.guard.js';
import { DgroupController } from './dgroup.controller.js';
import { DgroupService } from './dgroup.service.js';

describe('DgroupController', () => {
  let controller: DgroupController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DgroupController],
      providers: [{ provide: DgroupService, useValue: {} }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<DgroupController>(DgroupController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
