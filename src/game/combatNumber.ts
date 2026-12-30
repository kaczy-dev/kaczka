const compact = new Intl.NumberFormat("pl-PL", {
  notation: "compact",
  maximumSignificantDigits: 3,
});

export function combatNumber(value: number) {
  return value < 10_000 ? value.toLocaleString("pl-PL") : compact.format(value);
}
