-- Dgroup-form registrants are not official membership applicants.
UPDATE "members"
SET "status" = 'none'
WHERE "membershipType" = 'dgroup'
  AND "status" = 'pending';
