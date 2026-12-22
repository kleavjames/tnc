import type { Metadata } from "next";
import { Suspense } from "react";
import { BndcView } from "../../../../components/bndc-view";
import { WriteAccessProvider } from "../../../../components/write-access";
import { listBndcRegistrations } from "../../../../lib/bndc";
import { listChurchBranches } from "../../../../lib/church-branches";
import { requirePermission } from "../../../../lib/require-permission";

export const metadata: Metadata = {
  title: "Confirmed slots",
};

export default async function BndcConfirmedSlotsPage() {
  const { canWrite } = await requirePermission("bndc");
  const [registrations, churchBranches] = await Promise.all([
    listBndcRegistrations(),
    listChurchBranches(),
  ]);
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <Suspense>
        <BndcView
          registrations={registrations}
          churchBranches={churchBranches}
        />
      </Suspense>
    </WriteAccessProvider>
  );
}
