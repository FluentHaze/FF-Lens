import { colorHex } from "./utils.ts";

export function matchesProperty(
  query: string,
  group: string,
  name: string,
  value: string,
) {
  const haystack = [group, name, name.replaceAll("-", " "), value];
  if (name.includes("color")) haystack.push(colorHex(value));
  const text = haystack.join(" ").toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((part) => text.includes(part));
}
