import { SignalRows, type Signal } from "@/components/SignalRows";
import type { Experience } from "@/data/experience";

/** Months since year 0, so ranges are plain subtraction */
function monthIndex(value: string) {
  const [year, month] = value.split("-").map(Number);
  return year * 12 + month - 1;
}

/** Work out the time axis on the server (at build), so the client never disagrees about "now". */
export function SignalChart({ jobs }: { jobs: Experience[] }) {
  const now = new Date();
  const current = now.getFullYear() * 12 + now.getMonth();
  const first = Math.min(...jobs.map((j) => monthIndex(j.from)));
  // One spare month after the last edge so falling edges are visible
  const end =
    Math.max(current, ...jobs.map((j) => monthIndex(j.to ?? j.from))) + 2;

  const signals: Signal[] = jobs.map((j) => ({
    company: j.company,
    dates: `${j.start} – ${j.end}`,
    from: monthIndex(j.from) - first,
    to: j.to ? monthIndex(j.to) + 1 - first : null,
  }));

  return <SignalRows signals={signals} first={first} months={end - first} />;
}
