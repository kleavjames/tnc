-- AddEnumValue
-- Must be its own migration so Postgres can commit before the value is used.
ALTER TYPE "MemberStatus" ADD VALUE 'none';
