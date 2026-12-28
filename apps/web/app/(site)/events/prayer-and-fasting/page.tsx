import type { Metadata } from "next";
import { Bebas_Neue, Instrument_Serif } from "next/font/google";
import Image from "next/image";
import { DownloadIcon, MapPinIcon } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { cn } from "@repo/ui/lib/utils";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
});

const condensed = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Faith in the Fire",
  description:
    "3-Day Prayer and Fasting 2027. January 13-15, 6-8PM at TNC Center.",
};

const detailClass = cn(
  condensed.className,
  "text-5xl leading-[0.95] sm:absolute sm:top-[47%] sm:-translate-y-1/2 lg:text-7xl",
);

const days = [
  {
    day: 1,
    title: "When Faith Is Tested",
    stage: "Tested",
    meaning: "Our faith is revealed",
    focus: "Perseverance",
  },
  {
    day: 2,
    title: "When God Doesn’t Remove the Fire",
    stage: "Refined",
    meaning: "Our faith is strengthened",
    focus: "Conviction and courage",
  },
  {
    day: 3,
    title: "Faithful Through the Fire",
    stage: "Unshaken",
    meaning: "Our faith remains steadfast",
    focus: "Surrender and steadfastness",
  },
];

function BrushStroke({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 720 70"
      className={cn("fill-[#f4520f]", className)}
    >
      <path d="M8 66C70 38 150 20 262 14c96-5 190-6 292-4l-6 6c60-1 112 1 166 8-74-2-132-1-190 2l8-6c-92 1-168 5-238 12C190 40 102 50 8 66Z" />
      <path d="M70 62c52-24 128-36 214-40-70 9-138 21-214 40ZM420 24c80-8 170-8 262 0-92-1-176 0-262 0Z" />
    </svg>
  );
}

export default function PrayerAndFasting() {
  return (
    <main className="flex flex-1 flex-col overflow-hidden bg-[#f3f2f1] text-[#0a0a0a]">
      <div className="flex flex-col items-center px-6 py-16 text-center lg:py-20">
        <h1 className="flex flex-col items-center uppercase">
          <span className="text-[clamp(4.25rem,21vw,10rem)] leading-[0.85] font-black tracking-tight">
            Faith
          </span>
          <BrushStroke className="-my-1 w-[min(92vw,44rem)] sm:-my-3" />
          <span
            className={cn(
              serif.className,
              "text-[clamp(3.75rem,18vw,8.5rem)] leading-[0.85] italic",
            )}
          >
            In the
          </span>
          <span className="text-[clamp(4.25rem,21vw,10rem)] leading-[0.95] font-black tracking-tight">
            Fire
          </span>
        </h1>

        <p className="mt-3 text-base font-bold tracking-wide text-balance uppercase sm:text-2xl lg:text-3xl">
          3-Day Prayer and Fasting 2027
        </p>

        <div className="relative mt-4 flex w-full max-w-4xl flex-wrap items-center justify-center gap-x-12 gap-y-4">
          <Image
            src="/events/faith-in-the-fire.webp"
            alt="A bonfire burning over dark rocks"
            width={1002}
            height={666}
            sizes="(min-width: 896px) 896px, 100vw"
            priority
            className="h-auto w-full"
          />
          <p className={cn(detailClass, "sm:left-0")}>
            <time dateTime="2027-01-13">
              Jan
              <br />
              13-15
            </time>
          </p>
          <p className={cn(detailClass, "self-center sm:right-0")}>6-8PM</p>
        </div>

        <div className="mt-8 flex w-full max-w-3xl items-center gap-4 sm:gap-6">
          <span aria-hidden="true" className="h-0.5 flex-1 bg-current" />
          <p className="flex items-center gap-2 text-xl font-bold tracking-wide whitespace-nowrap uppercase sm:text-3xl">
            <MapPinIcon
              aria-hidden="true"
              className="size-8 fill-[#f4520f] text-[#f4520f] sm:size-10 [&_circle]:fill-[#f3f2f1] [&_circle]:stroke-[#f3f2f1]"
            />
            TNC Center
          </p>
          <span aria-hidden="true" className="h-0.5 flex-1 bg-current" />
        </div>

        <Button
          type="button"
          size="xl"
          className="mt-12 bg-[#0a0a0a] text-white hover:bg-[#0a0a0a]/85"
        >
          <DownloadIcon data-icon="inline-start" />
          Download PDF
        </Button>
      </div>

      <section
        aria-labelledby="series-overview"
        className="border-t border-black/10 bg-white px-6 py-16 lg:px-8 lg:py-24"
      >
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-12 lg:gap-16">
          <header className="flex max-w-3xl flex-col items-center gap-6 text-center">
            <div className="flex flex-col items-center gap-2">
              <h2
                id="series-overview"
                className="text-3xl font-black tracking-tight uppercase sm:text-5xl"
              >
                Series Overview
              </h2>
              <BrushStroke className="w-48 sm:w-64" />
            </div>
            <p className="text-lg leading-8 text-pretty sm:text-xl sm:leading-9">
              God doesn’t always remove us from the fire, because sometimes He
              uses the fire to refine our faith. That is the one idea all three
              nights build on.
            </p>
          </header>

          <figure className="flex w-full flex-col items-center gap-6 rounded-2xl bg-[#f3f2f1] px-6 py-10 text-center sm:px-12">
            <figcaption
              className={cn(
                condensed.className,
                "text-xl tracking-wider text-[#b93c08]",
              )}
            >
              Theme Verse: 1 Peter 1:6–7 (NIV)
            </figcaption>
            <blockquote
              className={cn(
                serif.className,
                "max-w-3xl text-2xl leading-snug text-pretty sm:text-3xl",
              )}
            >
              “In all this you greatly rejoice, though now for a little while
              you may have had to suffer grief in all kinds of trials. These
              have come so that the proven genuineness of your faith—of greater
              worth than gold, which perishes even though refined by fire—may
              result in praise, glory and honor when Jesus Christ is revealed.”
            </blockquote>
          </figure>

          <ol className="grid w-full gap-6 md:grid-cols-3">
            {days.map((item) => (
              <li
                key={item.day}
                className="flex flex-col gap-6 rounded-2xl border border-t-4 border-black/10 border-t-[#f4520f] p-6"
              >
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold tracking-[0.22em] text-muted-foreground uppercase">
                    Day {item.day}
                  </p>
                  <p
                    className={cn(
                      condensed.className,
                      "text-4xl leading-none tracking-wide text-[#b93c08]",
                    )}
                  >
                    {item.stage}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {item.meaning}
                  </p>
                </div>
                <h3 className="text-xl leading-snug font-bold text-balance">
                  {item.title}
                </h3>
                <dl className="mt-auto flex flex-col gap-1 border-t border-black/10 pt-4">
                  <dt className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                    Character focus
                  </dt>
                  <dd className="font-medium">{item.focus}</dd>
                </dl>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
