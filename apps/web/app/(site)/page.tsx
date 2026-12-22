import type { Metadata } from "next";
import { PlayIcon } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { BndcPromoModal } from "@/components/bndc-promo-modal";
import { TrueNorthMark } from "@/components/logo";
import { getPublicContent, isPublicHttpUrl } from "@/lib/public-content";

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "True North Church",
  url: "https://www.tnc.org.ph",
};

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default async function Home() {
  const content = await getPublicContent();
  const latestSermonUrl = isPublicHttpUrl(content.latestSermon)
    ? content.latestSermon
    : null;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <BndcPromoModal />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden">
        <TrueNorthMark className="pointer-events-none absolute top-1/2 left-1/2 size-112 -translate-x-1/2 -translate-y-1/2 opacity-[0.08]" />

        <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center gap-8 px-6 py-16 text-center lg:px-8 lg:py-20">
          <p className="text-sm font-semibold tracking-[0.22em] text-primary uppercase">
            Sundays | 10:00 AM & 5:00 PM | 9:30 AM
          </p>
          <h1 className="max-w-full text-balance text-[clamp(2.25rem,5.6vw,3.75rem)] font-extrabold uppercase leading-[0.92] tracking-tight">
            Always pointing to Christ
          </h1>
          <p className="max-w-lg text-lg leading-8 text-muted-foreground">
            True North is a church family pointing each other to Jesus — through
            honest worship, the Word, and real community. Come as you are.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="xl"
              nativeButton={false}
              render={
                <a
                  href="https://register.tnc.org.ph/dgroup"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              Join a Dgroup
            </Button>
            {latestSermonUrl ? (
              <Button
                size="xl"
                variant="outline"
                nativeButton={false}
                render={
                  <a
                    href={latestSermonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <PlayIcon data-icon="inline-start" />
                Watch latest sermon
              </Button>
            ) : (
              <Button size="xl" variant="outline" disabled>
                <PlayIcon data-icon="inline-start" />
                Watch latest sermon
              </Button>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
