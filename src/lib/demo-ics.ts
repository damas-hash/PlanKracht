/** Demo feed with a title on purpose. The app must never surface that title. */
export function demoIcs(key: string): string | null {
  if (key !== "eva") return null;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PlanKracht//Demo//NL",
    "BEGIN:VEVENT",
    "UID:demo-eva-1@plankracht",
    "DTSTART;TZID=Europe/Amsterdam:20270119T084500",
    "DTEND;TZID=Europe/Amsterdam:20270119T093000",
    "SUMMARY:Vertrouwelijk coachinggesprek",
    "DESCRIPTION:Dit onderwerp mag nergens verschijnen",
    "LOCATION:Geheim adres",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
