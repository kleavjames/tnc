import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { cn } from "@repo/ui/lib/utils";
import { condensed, Section, SectionHeading } from "./shared";

const kinds = [
  {
    kind: "Normal fast",
    means: "No food for a set period, with plenty of water.",
    suits: "Healthy adults who have fasted before.",
  },
  {
    kind: "Partial fast",
    means:
      "Skip one or two meals a day, or give up certain foods, as Daniel did (Daniel 10:2–3).",
    suits: "First-timers and people with physically demanding work.",
  },
  {
    kind: "Juice fast",
    means: "Take only juice and water in place of solid meals.",
    suits:
      "Those who need some energy through the day. It is not suitable for everyone, especially people with diabetes.",
  },
  {
    kind: "Object fast",
    means:
      "Give up something other than food, such as social media, games, shows or shopping, and give that time to God.",
    suits: "Children, and anyone who should not go without food.",
  },
];

const kindClass = cn(
  condensed.className,
  "text-2xl tracking-wide text-[#b93c08]",
);

const headClass = cn(
  condensed.className,
  "h-12 px-4 text-lg tracking-wider text-white",
);

const cellClass = "p-4 align-top text-base leading-7 whitespace-normal";

export function FastingKinds() {
  return (
    <Section labelledBy="fasting-kinds" tone="paper" className="max-w-5xl">
      <SectionHeading id="fasting-kinds">
        Different Kinds of Fasting
      </SectionHeading>
      <p className="text-base leading-8 text-pretty sm:text-lg sm:leading-9">
        There is no single correct way to fast. Ask God what He wants you to lay
        down, choose something honest and safe, and tell someone who can pray
        with you.
      </p>

      <div className="hidden rounded-2xl border border-black/10 bg-white md:block">
        <Table className="overflow-hidden rounded-2xl">
          <TableHeader>
            <TableRow className="bg-[#0a0a0a] hover:bg-[#0a0a0a]">
              <TableHead className={headClass}>Kind</TableHead>
              <TableHead className={headClass}>What it means</TableHead>
              <TableHead className={headClass}>May suit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kinds.map((item) => (
              <TableRow key={item.kind} className="hover:bg-transparent">
                <TableHead
                  scope="row"
                  className={cn(kindClass, "h-auto p-4 align-top")}
                >
                  {item.kind}
                </TableHead>
                <TableCell className={cellClass}>{item.means}</TableCell>
                <TableCell className={cellClass}>{item.suits}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="flex flex-col gap-4 md:hidden">
        {kinds.map((item) => (
          <li
            key={item.kind}
            className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white p-5"
          >
            <h3 className={kindClass}>{item.kind}</h3>
            <p className="leading-7">{item.means}</p>
            <p className="border-t border-black/10 pt-3 leading-7">
              <span className="block text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                May suit
              </span>
              {item.suits}
            </p>
          </li>
        ))}
      </ul>

      <p className="text-base leading-8 text-pretty sm:text-lg sm:leading-9">
        Whichever you choose, fill the space. A skipped meal without prayer is
        only a skipped meal. Married couples may also agree to set aside
        intimacy for a short time in order to pray (1 Corinthians 7:5).
      </p>
    </Section>
  );
}
