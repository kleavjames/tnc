import { Bebas_Neue, Instrument_Serif } from "next/font/google";
import { cn } from "@repo/ui/lib/utils";

export const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const condensed = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
});

export function BrushStroke({ className }: { className?: string }) {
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

/** A full-width band. `tone` alternates so neighbouring sections stay distinct. */
export function Section({
  labelledBy,
  tone,
  className,
  children,
}: {
  labelledBy: string;
  tone: "white" | "paper";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        "border-t border-black/10 px-6 py-16 lg:px-8 lg:py-24",
        tone === "white" ? "bg-white" : "bg-[#f3f2f1]",
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full max-w-3xl flex-col gap-8",
          className,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  children,
}: {
  id: string;
  eyebrow?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      {eyebrow ? (
        <p
          className={cn(
            condensed.className,
            "text-3xl leading-none tracking-wide text-[#b93c08]",
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        id={id}
        className="text-3xl font-black tracking-tight text-balance uppercase sm:text-5xl"
      >
        {children}
      </h2>
      <BrushStroke className="w-48 sm:w-64" />
    </div>
  );
}

export function VerseQuote({
  reference,
  className,
  children,
}: {
  reference: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <figure
      className={cn(
        "flex flex-col gap-2 border-l-4 border-[#f4520f] bg-white px-6 py-6 shadow-sm ring-1 ring-black/5 sm:px-8",
        className,
      )}
    >
      <blockquote
        className={cn(
          serif.className,
          "text-2xl leading-snug text-pretty sm:text-[1.7rem]",
        )}
      >
        {children}
      </blockquote>
      <figcaption
        className={cn(
          condensed.className,
          "text-lg tracking-wider text-[#b93c08]",
        )}
      >
        ({reference})
      </figcaption>
    </figure>
  );
}
