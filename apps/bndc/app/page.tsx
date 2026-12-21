import Image from "next/image";

const TOTAL_SLOTS = 50;
const SLOTS_REMAINING = 50;

function getSlotState(remainingInput: number, totalInput: number) {
  const total = Math.max(1, totalInput);
  const remaining = Math.min(total, Math.max(0, remainingInput));
  const soldOut = remaining === 0;
  const low = remaining > 0 && remaining <= 10;

  return {
    total,
    remaining,
    soldOut,
    open: !soldOut,
    unitLabel: remaining === 1 ? "slot remaining" : "slots remaining",
    barWidth: `${Math.round((remaining / total) * 100)}%`,
    countColor: low || soldOut ? "#C7311E" : "#161A26",
    stripLabel: soldOut
      ? "Fully booked"
      : `${remaining} ${remaining === 1 ? "slot remaining" : "slots remaining"}`,
    stripNote: soldOut
      ? "Registration is closed"
      : low
        ? "Almost full — secure yours now"
        : "Secure yours by sending your payment",
  };
}

const speakers = [
  { number: "01", title: "Ptr.", name: "Don Mebrano" },
  { number: "02", title: "Ptra.", name: "Jecilie Mebrano" },
  { number: "03", title: "Ptra.", name: "Meliza Anne Benedicto" },
] as const;

export default function Home() {
  const slots = getSlotState(SLOTS_REMAINING, TOTAL_SLOTS);

  return (
    <div className="min-h-screen bg-[#EAE7E2] text-[#161A26]">
      <header className="sticky top-0 z-10 border-b border-[rgba(22,26,38,0.12)] bg-[rgba(234,231,226,0.94)] backdrop-blur-[8px]">
        <div className="bg-[#161A26] px-4 py-2.5 text-center text-sm font-semibold tracking-[0.03em] text-[#EAE7E2]">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#F2A72C] align-[1px]" />
          <strong className="text-[15px] text-[#F2A72C]">
            {slots.stripLabel}
          </strong>
          {" · "}
          {slots.stripNote}
        </div>
        <nav className="mx-auto flex max-w-310 flex-wrap items-center justify-between gap-4 px-8 py-4">
          <a
            href="#top"
            className="flex items-baseline gap-2.5 text-[#161A26] no-underline"
          >
            <span className="font-display text-[28px] tracking-[0.02em]">
              BNDC 2027
            </span>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#5A5D66] uppercase">
              Made New
            </span>
          </a>
          <div className="flex flex-wrap items-center gap-7 text-sm font-semibold">
            <a href="#trailer" className="no-underline">
              Trailer
            </a>
            <a href="#details" className="no-underline">
              Details
            </a>
            <a href="#speakers" className="no-underline">
              Speakers
            </a>
            <a
              href="#pay"
              className="btn-primary inline-flex min-h-11 items-center rounded-full bg-[#E8402A] px-5 py-3 text-white no-underline"
            >
              Secure a slot
            </a>
          </div>
        </nav>
      </header>

      <main>
        <section
          id="top"
          className="mx-auto flex max-w-310 flex-wrap items-center gap-14 px-8 pt-18 pb-22"
        >
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-7">
            <p className="m-0 text-[13px] font-bold tracking-[0.18em] text-[#5A5D66] uppercase">
              Beyond the Numbers Discipleship Conference
            </p>
            <h1 className="m-0 font-display text-[clamp(88px,13vw,176px)] leading-[0.88] font-normal tracking-[0.005em] uppercase">
              <span className="block text-[#161A26]">Made</span>
              <span className="block bg-linear-to-r from-[#E8402A] to-[#F2A72C] bg-clip-text text-transparent">
                New
              </span>
            </h1>
            <p className="mb-0 mt-[-1.5] origin-left -rotate-1 font-script text-[44px] leading-none text-[#E8402A]">
              Becoming like Christ
            </p>
            <div className="flex flex-wrap gap-x-8 gap-y-3 text-base font-semibold">
              <span>February 27, 2027 · Saturday</span>
              <span>10AM – 5PM</span>
              <span>Registration ₱1,000</span>
            </div>
            <div className="flex flex-wrap gap-3.5 pt-4">
              <a
                href="#pay"
                className="btn-primary inline-flex min-h-13 items-center rounded-full bg-[#E8402A] px-7 py-4 text-base font-bold text-white no-underline"
              >
                Secure your slot
              </a>
              <a
                href="#pay"
                className="btn-ghost inline-flex min-h-13 items-center rounded-full border-2 border-[#161A26] bg-transparent px-7 py-4 text-base font-bold text-[#161A26] no-underline"
              >
                Send payment
              </a>
            </div>
          </div>
          <div className="relative aspect-[7/10] w-full max-w-130 min-w-0 flex-[1_1_440px] overflow-hidden rounded-[20px] shadow-[0_24px_60px_rgba(22,26,38,0.22)]">
            <Image
              src="/bndc-hero-hands.png"
              alt="Hands shaping a clay vase with golden cracks"
              fill
              preload
              sizes="(max-width: 768px) 100vw, 520px"
              className="object-cover object-[center_62%]"
            />
          </div>
        </section>

        <section
          id="trailer"
          className="bg-[#161A26] px-8 py-24 text-[#EAE7E2]"
        >
          <div className="mx-auto flex max-w-280 flex-col gap-9">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-2.5">
                <p className="m-0 text-[13px] font-bold tracking-[0.18em] text-[#F2A72C] uppercase">
                  Official trailer
                </p>
                <h2 className="m-0 font-display text-[56px] leading-none font-normal uppercase">
                  Watch the trailer
                </h2>
              </div>
              <p className="m-0 max-w-105 text-base leading-[1.6] text-[#B9BBC2]">
                A one-day gathering for disciples and disciple-makers on what it
                means to be shaped by the Potter.
              </p>
            </div>
            <video
              className="aspect-video w-full rounded-2xl bg-black"
              controls
              preload="metadata"
              playsInline
            >
              <source src="/bndc-trailer.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          </div>
        </section>

        <section id="details" className="mx-auto max-w-310 px-8 pt-24 pb-12">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] border-t-2 border-[#161A26]">
            <div className="flex flex-col gap-2 py-7 pr-6">
              <p className="m-0 text-xs font-bold tracking-[0.16em] text-[#C7311E] uppercase">
                Date
              </p>
              <p className="m-0 font-display text-[34px] leading-[1.1]">
                Feb 27, 2027
              </p>
              <p className="m-0 text-[15px] text-[#5A5D66]">Saturday</p>
            </div>
            <div className="flex flex-col gap-2 py-7 pr-6">
              <p className="m-0 text-xs font-bold tracking-[0.16em] text-[#C7311E] uppercase">
                Time
              </p>
              <p className="m-0 font-display text-[34px] leading-[1.1]">
                10AM – 5PM
              </p>
              <p className="m-0 text-[15px] text-[#5A5D66]">
                Doors open 9:30AM
              </p>
            </div>
            <div className="flex flex-col gap-2 py-7 pr-6">
              <p className="m-0 text-xs font-bold tracking-[0.16em] text-[#C7311E] uppercase">
                Registration
              </p>
              <p className="m-0 font-display text-[34px] leading-[1.1]">
                ₱1,000
              </p>
              <p className="m-0 text-[15px] text-[#5A5D66]">Per person</p>
            </div>
            <div className="flex flex-col gap-2 py-7 pr-6">
              <p className="m-0 text-xs font-bold tracking-[0.16em] text-[#C7311E] uppercase">
                Venue
              </p>
              <p className="m-0 font-display text-[34px] leading-[1.1]">
                [VENUE NAME]
              </p>
              <p className="m-0 text-[15px] text-[#5A5D66]">
                [Address, Davao City]
              </p>
            </div>
            <div className="flex flex-col gap-2 py-7 pr-6">
              <p className="m-0 text-xs font-bold tracking-[0.16em] text-[#C7311E] uppercase">
                Slots remaining
              </p>
              <p
                className="m-0 font-display text-[34px] leading-[1.1]"
                style={{ color: slots.countColor }}
              >
                {slots.remaining} left
              </p>
              <p className="m-0 text-[15px] text-[#5A5D66]">
                Out of {slots.total} slots
              </p>
            </div>
          </div>
        </section>

        <section
          id="speakers"
          className="mx-auto grid max-w-310 grid-cols-1 gap-10 px-8 pt-12 pb-24 md:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] md:items-start md:gap-12"
        >
          <div className="flex flex-col gap-3 md:pt-1">
            <p className="m-0 text-[13px] font-bold tracking-[0.18em] text-[#C7311E] uppercase">
              Speakers
            </p>
            <h2 className="m-0 font-display text-[clamp(40px,5vw,64px)] leading-[0.92] font-normal uppercase">
              Who you&apos;ll
              <br />
              hear from
            </h2>
          </div>
          <ol className="m-0 list-none border-t border-[#161A26] p-0">
            {speakers.map((speaker) => (
              <li
                key={speaker.name}
                className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b border-[#161A26] py-6 md:flex-nowrap md:gap-x-8 md:py-7"
              >
                <span className="w-7 shrink-0 text-[13px] font-bold tracking-[0.08em] text-[#C7311E]">
                  {speaker.number}
                </span>
                <span className="w-14 shrink-0 text-[13px] font-bold tracking-[0.12em] text-[#5A5D66] uppercase">
                  {speaker.title}
                </span>
                <span className="min-w-0 font-display text-[clamp(32px,4.6vw,56px)] leading-none font-normal tracking-[0.01em] uppercase">
                  {speaker.name}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section id="pay" className="bg-[#E8402A] px-8 py-24">
          <div className="mx-auto box-border flex max-w-270 flex-wrap items-start gap-12 rounded-3xl bg-[#161A26] p-6 text-[#EAE7E2] sm:p-12">
            <div className="flex max-w-90 min-w-0 flex-[1_1_300px] flex-col gap-4">
              <div className="flex w-full flex-col items-center gap-4 rounded-2xl bg-white px-5 pt-5 pb-6 text-[#161A26]">
                <Image
                  src="/gcash-qr-code.png"
                  alt="GCash QR code for BNDC 2027 registration payment"
                  width={600}
                  height={600}
                  unoptimized
                  className="h-auto w-full"
                />
                <div className="flex flex-col items-center gap-1 text-center">
                  <p className="m-0 text-[13px] font-bold tracking-[0.14em] text-[#007DFE] uppercase">
                    GCash
                  </p>
                  <p className="m-0 text-lg font-bold">BNDC</p>
                  <p className="m-0 font-display text-[34px] leading-none">
                    ₱1,000.00
                  </p>
                </div>
              </div>
              <p className="m-0 text-center text-[13px] text-[#B9BBC2]">
                Scan with GCash or your banking app
              </p>
            </div>
            <div className="flex min-w-0 flex-[999_1_380px] flex-col gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2.5 rounded-[14px] border border-[rgba(242,167,44,0.45)] bg-[rgba(242,167,44,0.12)] px-[18px] py-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-[44px] leading-none text-[#F2A72C]">
                      {slots.remaining}
                    </span>
                    <span className="text-[15px] font-extrabold tracking-[0.08em] uppercase">
                      {slots.unitLabel}
                    </span>
                    <span className="ml-auto text-[13px] text-[#B9BBC2]">
                      of {slots.total}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[rgba(234,231,226,0.15)]">
                    <div
                      className="h-full rounded-full bg-[#F2A72C]"
                      style={{ width: slots.barWidth }}
                    />
                  </div>
                </div>
                <h2 className="m-0 font-display text-[52px] leading-none font-normal uppercase">
                  Send your payment
                </h2>
                <p className="m-0 text-base leading-[1.6] text-[#B9BBC2]">
                  Your slot is confirmed once your payment is received. The
                  count above goes down with each confirmed payment.
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 border-y border-[rgba(234,231,226,0.2)] py-5">
                <span className="text-[15px] text-[#B9BBC2]">
                  Registration fee, per person
                </span>
                <span className="font-display text-[44px] leading-none">
                  ₱1,000
                </span>
              </div>
              <div className="flex flex-col gap-3.5">
                <p className="m-0 text-xs font-bold tracking-[0.16em] text-[#F2A72C] uppercase">
                  How to pay
                </p>
                <ol className="m-0 flex list-decimal flex-col gap-2.5 pl-5.5 text-base leading-[1.55] text-[#EAE7E2]">
                  <li>Scan the Gcash QR code and pay ₱1,000</li>
                  <li>
                    Send your full name and the reference # or screenshot of
                    payment to Pamela Pearl Olmedo
                  </li>
                  <li>
                    Then wait for the confirmation from Pamela Pearl Olmedo
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-310 flex-wrap items-center justify-between gap-4 px-8 py-12 text-sm text-[#5A5D66]">
        <span>
          <strong className="text-[#161A26]">Beyond the Numbers</strong>{" "}
          Discipleship Conference 2027
        </span>
        <span>Questions? [CONTACT EMAIL OR PAGE]</span>
      </footer>
    </div>
  );
}
