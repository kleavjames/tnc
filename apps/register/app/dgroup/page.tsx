import { Suspense } from "react";
import { MembershipForm } from "@/components/membership-form";
import { getChurchBranches } from "@/lib/church-branches";

export default function DgroupJoinPage() {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <DgroupRegistrationForm />
    </Suspense>
  );
}

async function DgroupRegistrationForm() {
  const branches = await getChurchBranches();
  return <MembershipForm branches={branches} membershipType="dgroup" />;
}
