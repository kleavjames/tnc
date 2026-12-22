import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BndcService } from './bndc.service.js';

function service(prisma: object) {
  return new BndcService(prisma as never);
}

const member = {
  id: 'm1',
  membershipId: 'TNC-00001-26',
  firstName: 'Bea',
  lastName: 'Ramos',
  mobileNumber: '09171234567',
  email: 'bea@example.com',
  branch: { id: 'br1', name: 'TNC', branch: 'Northgate' },
};

const registration = {
  id: 'r1',
  createdAt: new Date('2026-12-21T00:00:00.000Z'),
  member,
};

describe('BndcService', () => {
  it('lists confirmed members', async () => {
    const findMany = vi.fn().mockResolvedValue([registration]);
    const result = await service({
      bndcRegistration: { findMany },
    }).list();

    expect(findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        createdAt: true,
        member: {
          select: {
            id: true,
            membershipId: true,
            firstName: true,
            lastName: true,
            mobileNumber: true,
            email: true,
            branch: { select: { id: true, name: true, branch: true } },
          },
        },
      },
      orderBy: [
        { member: { lastName: 'asc' } },
        { member: { firstName: 'asc' } },
      ],
    });
    expect(result).toEqual([
      {
        id: 'r1',
        memberId: 'm1',
        membershipId: 'TNC-00001-26',
        firstName: 'Bea',
        lastName: 'Ramos',
        mobileNumber: '09171234567',
        email: 'bea@example.com',
        branch: { id: 'br1', name: 'TNC', branch: 'Northgate' },
        confirmedAt: '2026-12-21T00:00:00.000Z',
      },
    ]);
  });

  it('returns no search results until there is a query', async () => {
    const findMany = vi.fn();
    const bndc = service({ member: { findMany } });

    await expect(bndc.availableMembers(undefined, '')).resolves.toEqual([]);
    await expect(bndc.availableMembers(undefined, '   ')).resolves.toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('searches approved members who are not already confirmed', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ member: { findMany } }).availableMembers(undefined, ' ana ');

    const match = { contains: 'ana', mode: 'insensitive' };
    expect(findMany).toHaveBeenCalledWith({
      where: {
        status: 'approved',
        bndcRegistration: null,
        OR: [
          { firstName: match },
          { lastName: match },
          { email: match },
          { mobileNumber: match },
          { membershipId: match },
        ],
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: 8,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        membershipId: true,
      },
    });
  });

  it('confirms an approved member when slots remain', async () => {
    const create = vi.fn().mockResolvedValue(registration);
    const result = await service({
      member: {
        findUnique: vi.fn().mockResolvedValue({ id: 'm1', status: 'approved' }),
      },
      $transaction: vi.fn(async (fn: (tx: object) => unknown) =>
        fn({
          bndcRegistration: {
            count: vi.fn().mockResolvedValue(3),
            create,
          },
        }),
      ),
    }).confirm(undefined, { memberId: 'm1' });

    expect(create).toHaveBeenCalledWith({
      data: { memberId: 'm1' },
      select: expect.any(Object),
    });
    expect(result.memberId).toBe('m1');
  });

  it('rejects confirming a missing member', async () => {
    await expect(
      service({
        member: { findUnique: vi.fn().mockResolvedValue(null) },
      }).confirm(undefined, { memberId: 'missing' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects confirming a member who is not approved', async () => {
    await expect(
      service({
        member: {
          findUnique: vi.fn().mockResolvedValue({ id: 'm1', status: 'pending' }),
        },
      }).confirm(undefined, { memberId: 'm1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a duplicate confirmation', async () => {
    await expect(
      service({
        member: {
          findUnique: vi.fn().mockResolvedValue({ id: 'm1', status: 'approved' }),
        },
        $transaction: vi.fn(async (fn: (tx: object) => unknown) =>
          fn({
            bndcRegistration: {
              count: vi.fn().mockResolvedValue(1),
              create: vi.fn().mockRejectedValue({ code: 'P2002' }),
            },
          }),
        ),
      }).confirm(undefined, { memberId: 'm1' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('blocks confirmation when 50 members are already confirmed', async () => {
    const create = vi.fn();
    await expect(
      service({
        member: {
          findUnique: vi.fn().mockResolvedValue({ id: 'm1', status: 'approved' }),
        },
        $transaction: vi.fn(async (fn: (tx: object) => unknown) =>
          fn({
            bndcRegistration: {
              count: vi.fn().mockResolvedValue(50),
              create,
            },
          }),
        ),
      }).confirm(undefined, { memberId: 'm1' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });

  it('removes a confirmation', async () => {
    const remove = vi.fn().mockResolvedValue({});
    await expect(
      service({ bndcRegistration: { delete: remove } }).remove(undefined, 'm1'),
    ).resolves.toEqual({ deleted: true });
    expect(remove).toHaveBeenCalledWith({ where: { memberId: 'm1' } });
  });

  it('returns 404 when removing a member who is not confirmed', async () => {
    await expect(
      service({
        bndcRegistration: {
          delete: vi.fn().mockRejectedValue({ code: 'P2025' }),
        },
      }).remove(undefined, 'm1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns remaining slots from the confirmed count', async () => {
    await expect(
      service({
        bndcRegistration: { count: vi.fn().mockResolvedValue(12) },
      }).slots(),
    ).resolves.toEqual({ total: 50, confirmed: 12, remaining: 38 });
  });
});
