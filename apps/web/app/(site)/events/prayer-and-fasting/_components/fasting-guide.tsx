import { cn } from "@repo/ui/lib/utils";
import { Section, SectionHeading, serif, VerseQuote } from "./shared";

const subheadingClass =
  "border-b-2 border-current pb-3 text-xl font-extrabold tracking-wide uppercase sm:text-2xl";

export function FastingGuide() {
  return (
    <Section labelledBy="guide" tone="paper" className="gap-10">
      <div className="flex flex-col gap-4">
        <SectionHeading id="guide" eyebrow="Guide">
          Let’s Pray and Fast Together
        </SectionHeading>
        <p className={cn(serif.className, "text-2xl italic sm:text-3xl")}>
          Three days to seek God with one heart.
        </p>
      </div>

      <div className="flex flex-col gap-5 text-base leading-8 text-pretty sm:text-lg sm:leading-9">
        <h3 className={subheadingClass}>What is prayer?</h3>
        <p>
          Prayer is talking with God and listening to Him. We come to the Father
          because Jesus has opened the way, and the Holy Spirit helps us when we
          do not know what to say. We bring Him our worship, our sins, our
          thanks and our needs.
        </p>
        <p>
          Prayer is more than getting God to agree with our plans. As we stay
          with Him in His Word, He shapes what we want until it looks more like
          what He wants.
        </p>
        <VerseQuote reference="1 John 5:14">
          “This is the confidence we have in approaching God: that if we ask
          anything according to his will, he hears us.”
        </VerseQuote>
      </div>

      <div className="flex flex-col gap-5 text-base leading-8 text-pretty sm:text-lg sm:leading-9">
        <h3 className={subheadingClass}>What is fasting?</h3>
        <p>
          Fasting is choosing to go without food for a set time so that we can
          give ourselves to God in prayer and in His Word. Each hunger pang
          becomes a reminder to pray: “Lord, I need You more than this.”
        </p>
        <p>
          In the Bible, people fasted when they repented, when they grieved,
          when they needed direction, and when they were about to begin
          something new (Nehemiah 1:4; Daniel 9:3; Acts 13:2–3). Fasting does
          not earn God’s favor or force His hand. It clears away what distracts
          us so that we can seek Him with our whole heart.
        </p>
      </div>
    </Section>
  );
}
