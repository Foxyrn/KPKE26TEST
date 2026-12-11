export function formatSchedule(value: string): string {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatVoterName(value: string): string {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length <= 2) return words.join(" ");

  const [first, second, ...rest] = words;
  const initials = rest
    .map((word) => `${word.charAt(0).toUpperCase()}.`)
    .join(" ");

  return `${first} ${second} ${initials}`;
}
