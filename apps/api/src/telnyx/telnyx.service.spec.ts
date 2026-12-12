import { Test, TestingModule } from '@nestjs/testing';
import { TelnyxService } from './telnyx.service.js';

describe('TelnyxService', () => {
  let service: TelnyxService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TelnyxService],
    }).compile();

    service = module.get<TelnyxService>(TelnyxService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it.each([
    ['(0909) 859 7494', '+639098597494'],
    ['09471469092', '+639471469092'],
    ['639922501549', '+639922501549'],
    ['+63 954 983 6477', '+639549836477'],
    ['+639150532632', '+639150532632'],
    ['(918) 446 2464', '+639184462464'],
    ['0917-123-4567', '+639171234567'],
    ['+63 0917 123 4567', '+639171234567'],
    ['00639171234567', '+639171234567'],
  ])('formats %s as %s', (input, expected) => {
    expect(service.formatPhoneNumber(input)).toBe(expected);
  });
});
