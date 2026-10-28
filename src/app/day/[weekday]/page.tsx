import { notFound } from "next/navigation";
import { WEEKDAYS, type Weekday } from "@/data/types";
import { DAY_NAMES } from "@/lib/date";
import { DayView } from "./DayView";

export const dynamicParams = false;

export function generateStaticParams() {
  return WEEKDAYS.map((wd) => ({ weekday: String(wd) }));
}

export async function generateMetadata(props: PageProps<"/day/[weekday]">) {
  const { weekday } = await props.params;
  return { title: DAY_NAMES[Number(weekday)] ?? "Kun" };
}

export default async function DayPage(props: PageProps<"/day/[weekday]">) {
  const { weekday } = await props.params;
  const wd = Number(weekday);
  if (!(WEEKDAYS as number[]).includes(wd)) notFound();
  return <DayView weekday={wd as Weekday} />;
}
