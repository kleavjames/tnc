import type { Metadata } from "next";
import { Suspense } from "react";
import { BndcView } from "../../../../components/bndc-view";
import { listBndcRegistrations } from "../../../../lib/bndc";
import { listChurchBranches } from "../../../../lib/church-branches";

export const metadata: Metadata = {
  title: "Confirmed slots",
};

export default async function BndcConfirmedSlotsPage() {
  const [registrations, churchBranches] = await Promise.all([
    listBndcRegistrations(),
    listChurchBranches(),
  ]);
  return (
    <Suspense>
      <BndcView
        registrations={registrations}
        churchBranches={churchBranches}
      />
    </Suspense>
  );
}
