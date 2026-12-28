import { cn } from "@repo/ui/lib/utils";
import { Section, SectionHeading, serif } from "./shared";

const steps = [
  {
    title: "Confession",
    body: "Ask the Holy Spirit to show you what needs to come out into the light. Name it honestly, and receive the forgiveness Jesus has already paid for (1 John 1:9).",
    prayer: "“Lord, what is this fire bringing to the surface in me?”",
  },
  {
    title: "Adoration",
    body: "Praise God for who He is before you ask Him for anything. He is Jehovah Jireh, the Lord who provides, and Immanuel, God with us.",
    prayer: "“Lord, You are worthy, even here.”",
  },
  {
    title: "Supplication",
    body: "Bring your requests to God, both the large and the small. Pray for others first, then for yourself, and leave the outcome with Him (1 Peter 5:7).",
    prayer: "“Lord, You are able. And even if You do not, I will trust You.”",
  },
  {
    title: "Thanksgiving",
    body: "Thank Him for specific things He has done. Then thank Him in advance for His presence in what you are still waiting for (Philippians 4:6).",
    prayer: "“Lord, thank You that I have never been alone in the fire.”",
  },
];

export function HowToPray() {
  return (
    <Section labelledBy="how-to-pray" tone="paper">
      <SectionHeading id="how-to-pray">How to Pray: C-A-S-T</SectionHeading>
      <p className="text-base leading-8 text-pretty sm:text-lg sm:leading-9">
        If you are not sure how to begin, use these four steps. They work well
        with any Bible passage: read a few verses, then let each step grow out
        of what you read.
      </p>

      <ol className="flex flex-col divide-y-2 divide-[#0a0a0a] border-t-2 border-[#0a0a0a]">
        {steps.map((step) => (
          <li key={step.title} className="flex gap-4 py-6 sm:gap-8">
            <span
              aria-hidden="true"
              className="w-12 shrink-0 text-6xl leading-none font-black text-[#f4520f] sm:w-20 sm:text-8xl"
            >
              {step.title[0]}
            </span>
            <div className="flex flex-col gap-2">
              <h3 className="text-lg font-extrabold uppercase">{step.title}</h3>
              <p className="leading-7 text-pretty sm:leading-8">{step.body}</p>
              <p
                className={cn(
                  serif.className,
                  "text-2xl leading-snug text-[#b93c08] italic",
                )}
              >
                {step.prayer}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
