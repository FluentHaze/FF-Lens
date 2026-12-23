import { cssColorsToHex } from "./utils.ts";

export function matchesProperty(
  query: string,
  group: string,
  name: string,
  value: string,
) {
  // Reuse the exporter's tokenizer so gradients, borders and shadows are
  // searchable by color without mistaking quoted strings or URLs for colors.
  const text = [
    group,
    name,
    name.replaceAll("-", " "),
    value,
    cssColorsToHex(value),
  ]
    .join(" ")
    .toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((part) => {
      if (/^#(?:[\da-f]{3}|[\da-f]{4})$/.test(part)) {
        const expanded =
          "#" + [...part.slice(1)].map((digit) => digit.repeat(2)).join("");
        return (
          text.includes(expanded) ||
          new RegExp(`${part}(?![\\da-f])`).test(text)
        );
      }
      return text.includes(part);
    });
}
