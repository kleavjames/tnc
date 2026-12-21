import { BadRequestException } from '@nestjs/common';
import { parseMemberId, parseSearch } from './bndc.input.js';

describe('parseMemberId', () => {
  it('reads a trimmed member id', () => {
    expect(parseMemberId({ memberId: ' m1 ' })).toBe('m1');
  });

  it('rejects a missing member id', () => {
    expect(() => parseMemberId(null)).toThrow(BadRequestException);
    expect(() => parseMemberId({})).toThrow(BadRequestException);
    expect(() => parseMemberId({ memberId: '  ' })).toThrow(
      BadRequestException,
    );
  });
});

describe('parseSearch', () => {
  it('trims a search string and ignores other values', () => {
    expect(parseSearch(' ana ')).toBe('ana');
    expect(parseSearch(undefined)).toBe('');
    expect(parseSearch(12)).toBe('');
  });
});
