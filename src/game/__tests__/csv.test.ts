import { describe, it, expect } from "vitest";
import { toCsv, csvCell } from "../csv";

describe("eksport CSV", () => {
  it("cytuje komórki ze średnikiem i cudzysłowem", () => {
    expect(csvCell('Kaczka; "Złota"')).toBe('"Kaczka; ""Złota"""');
  });
  it("używa średnika jako separatora", () => {
    expect(toCsv(["a", "b"], [[1, 2]])).toBe("\uFEFFa;b\r\n1;2");
  });
});
