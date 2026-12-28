import { cn } from "@repo/ui/lib/utils";
import { condensed, Section, SectionHeading } from "./shared";

const steps = [
  {
    title: "Prepare your heart.",
    body: "Pray before you begin. Confess what you need to confess, and write down what you are asking God for.",
  },
  {
    title: "Ease in.",
    body: "In the days before, eat smaller, simpler meals and slowly cut down on coffee, tea and soft drinks.",
  },
  {
    title: "Drink water and rest.",
    body: "Keep drinking through the day, and avoid heavy exercise.",
  },
  {
    title: "Keep it quiet.",
    body: "Tell the people who need to know, and stay kind at home and at work.",
  },
  {
    title: "Ease out.",
    body: "Break your fast with small portions of soft, simple food. Return to normal meals gradually.",
  },
  {
    title: "If you stop early, there is no shame.",
    body: "God is not measuring your performance. Eat, thank Him, and keep praying.",
  },
];

const precautions = [
  "are pregnant or breastfeeding",
  "have diabetes, or heart, kidney or liver disease",
  "have a current or past eating disorder",
  "are underweight, anemic, frail or recovering from illness",
  "take prescription medicine",
  "are under 18 or an older adult",
];

export function StartAndEnd() {
  return (
    <Section labelledBy="start-and-end" tone="white">
      <SectionHeading id="start-and-end">
        Starting and Ending Your Fast
      </SectionHeading>

      <ul className="flex flex-col divide-y divide-black/10">
        {steps.map((step) => (
          <li
            key={step.title}
            className="flex gap-4 py-4 text-base leading-8 sm:text-lg"
          >
            <span
              aria-hidden="true"
              className="mt-2.5 size-3 shrink-0 rounded-full bg-[#f4520f]"
            />
            <p>
              <strong>{step.title}</strong> {step.body}
            </p>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-4 border-b-4 border-[#f4520f] bg-[#0a0a0a] p-6 leading-7 text-white sm:p-8">
        <h3
          className={cn(
            condensed.className,
            "text-4xl leading-none tracking-wide text-[#ff8a50]",
          )}
        >
          Precautions
        </h3>
        <p>
          <strong>Talk to your doctor before fasting from food.</strong> Do not
          go without food unless a doctor says it is safe for you if you:
        </p>
        <ul className="grid list-disc gap-x-10 gap-y-2 pl-5 marker:text-[#ff8a50] sm:grid-cols-2">
          {precautions.map((precaution) => (
            <li key={precaution}>{precaution}</li>
          ))}
        </ul>
        <p>
          Never stop or change your medicine in order to fast. If you feel
          faint, confused or very weak, or have chest pain or a racing
          heartbeat, stop fasting and get medical help right away.
        </p>
        <p>
          If food fasting is not safe for you, choose an object fast. It is not
          a lesser offering.
        </p>
      </div>
    </Section>
  );
}
