// A working set for the settings select. The API still accepts any real IANA name.
export const TIMEZONES = [
  "Europe/London",
  "Europe/Dublin",
  "Europe/Paris",
  "Europe/Berlin",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "Asia/Dhaka",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Pacific/Auckland",
  "UTC",
] as const;

export function timezoneOptions(current: string): string[] {
  return TIMEZONES.includes(current as (typeof TIMEZONES)[number]) ? [...TIMEZONES] : [current, ...TIMEZONES];
}
