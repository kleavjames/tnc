import { cn } from "@repo/ui/lib/utils";
import {
  condensed,
  Section,
  SectionHeading,
  serif,
  VerseQuote,
} from "./shared";

export function PastorMessage() {
  return (
    <Section labelledBy="pastor-message" tone="white">
      <SectionHeading id="pastor-message">
        A Message From Our Pastor
      </SectionHeading>

      <div className="flex flex-col gap-5 text-base leading-8 text-pretty sm:text-lg sm:leading-9">
        <p className={cn(serif.className, "text-3xl sm:text-4xl")}>
          Dear True North Church family,
        </p>
        <p>
          Every one of us is walking through something. For some it is a
          diagnosis, a debt, or a door that will not open. For others it is a
          quiet struggle that no one else knows about. When the heat rises, our
          first prayer is usually simple: “Lord, take me out of this.”
        </p>
        <p>
          It is good to pray that way. But Scripture also shows us a God who
          does some of His deepest work inside the fire. Abraham climbed Mount
          Moriah and learned that the Lord provides. Three young men were thrown
          into a furnace and found that they were not alone. Habakkuk faced the
          loss of everything and still chose to rejoice in God.
        </p>
        <p>
          That is why we begin 2027 with three days of prayer and fasting under
          the theme <strong>Faith in the Fire</strong>. God does not always
          remove us from the fire, because sometimes He uses the fire to refine
          our faith.
        </p>
        <VerseQuote reference="1 Peter 1:7">
          “These have come so that the proven genuineness of your faith—of
          greater worth than gold, which perishes even though refined by
          fire—may result in praise, glory and honor when Jesus Christ is
          revealed.”
        </VerseQuote>
        <p>
          So come as you are. Set aside food, noise and hurry, and make room to
          hear God. Use the devotions in the morning, join us each evening, and
          pray with your family and your Dgroup. Bring Him the request you have
          carried the longest, and trust Him with the answer.
        </p>
        <p>
          My prayer is that we will come out of these three days tested, refined
          and unshaken, and that people will see Jesus in us.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-base sm:text-lg">In Christ,</p>
        <p className="flex flex-col">
          <span className="text-xl font-extrabold">Kleavant James Olmedo</span>
          <span
            className={cn(
              condensed.className,
              "text-lg tracking-wider text-[#b93c08]",
            )}
          >
            Pastor, True North Church
          </span>
        </p>
      </div>
    </Section>
  );
}
