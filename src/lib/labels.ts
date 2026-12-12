export function requestStatusLabel(status: string): string {
  if (status === "confirmed") return "Bevestigd";
  if (status === "outreach") return "Uitgevraagd";
  return "Open";
}

export function responseStatusLabel(status: string): string {
  if (status === "yes") return "Ja, ik kan";
  if (status === "discuss") return "Even overleggen";
  if (status === "no") return "Nee, lukt niet";
  return "Wacht op reactie";
}

export function availabilityLabel(status: string): string {
  if (status === "short") return "Korte overlap";
  if (status === "busy") return "Bezet";
  return "Vrij";
}
