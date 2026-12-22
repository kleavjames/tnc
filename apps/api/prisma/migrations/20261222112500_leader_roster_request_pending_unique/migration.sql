-- One pending request per meeting, member, and type. Approved and denied rows stay as history.
CREATE UNIQUE INDEX "leader_roster_requests_one_pending" ON "leader_roster_requests"("meetingId", "memberId", "type") WHERE "status" = 'pending';
