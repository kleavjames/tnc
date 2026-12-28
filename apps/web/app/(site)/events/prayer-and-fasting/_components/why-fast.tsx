import { Section, SectionHeading, VerseQuote } from "./shared";

const reasons = [
  {
    title: "Jesus expects it",
    body: "In Matthew 6:16–18, Jesus says “when you fast,” not “if.” He speaks of fasting alongside giving and praying, as a normal part of following Him. He also tells us to do it for the Father and not for an audience.",
  },
  {
    title: "Jesus did it Himself",
    body: "Before His public ministry began, Jesus fasted for forty days in the wilderness (Matthew 4:1–11). His body was weak, but He answered every temptation with the Word of God.",
  },
  {
    title: "It humbles us",
    body: "An empty stomach reminds us how dependent we are. David spoke of humbling himself with fasting (Psalm 35:13). The fire does the same work: it shows us that we were never holding everything together.",
  },
  {
    title: "It helps us listen",
    body: "The leaders in Antioch were worshiping and fasting when the Holy Spirit set apart Barnabas and Saul for mission (Acts 13:2). When we turn down the noise, we become more ready to hear and obey.",
  },
  {
    title: "It leads us back to God",
    body: "Through the prophet Joel, God called His people to return to Him with fasting (Joel 2:12). Fasting helps us stop, tell the truth about our sin, and come home.",
  },
  {
    title: "It joins us in asking",
    body: "Ezra and the people fasted together before a dangerous journey, and God answered them (Ezra 8:21–23). When a church fasts together, no one has to stand in the fire alone.",
  },
];

export function WhyFast() {
  return (
    <Section labelledBy="why-fast" tone="white" className="max-w-5xl gap-10">
      <SectionHeading id="why-fast">Why Should We Fast?</SectionHeading>

      <ol className="grid gap-6 sm:grid-cols-2">
        {reasons.map((reason, index) => (
          <li
            key={reason.title}
            className="flex flex-col gap-3 rounded-2xl border border-t-4 border-black/10 border-t-[#f4520f] p-6"
          >
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-[#f4520f] text-sm font-black"
            >
              {index + 1}
            </span>
            <h3 className="text-lg font-extrabold uppercase">{reason.title}</h3>
            <p className="leading-7 text-pretty">{reason.body}</p>
          </li>
        ))}
      </ol>

      <VerseQuote reference="Ezra 8:23">
        “So we fasted and petitioned our God about this, and he answered our
        prayer.”
      </VerseQuote>
    </Section>
  );
}
