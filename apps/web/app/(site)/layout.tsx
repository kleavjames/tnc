import { PlanVisitModalProvider } from "../../components/plan-visit-modal";
import { SiteFooter } from "../../components/site-footer";
import { SiteHeader } from "../../components/site-header";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PlanVisitModalProvider>
      <SiteHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
    </PlanVisitModalProvider>
  );
}
