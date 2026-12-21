export const BNDC_SLOT_TOTAL = 50;

export type BndcRegistration = {
  id: string;
  memberId: string;
  membershipId: string | null;
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string | null;
  branch: { id: string; name: string; branch: string };
  confirmedAt: string;
};
