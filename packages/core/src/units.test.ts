import { describe, expect, it } from "vitest";
import { formatLength, fromMm, parseLength, toMm } from "./units";

describe("units", () => {
  it("converts to and from millimetres", () => {
    expect(toMm(1, "in")).toBe(25.4);
    expect(fromMm(254, "in")).toBe(10);
    expect(toMm(2.5, "cm")).toBe(25);
  });

  it("formats metric lengths", () => {
    expect(formatLength(18, "mm")).toBe("18 mm");
    expect(formatLength(18, "cm")).toBe("1.8 cm");
  });

  it("formats fractional inches", () => {
    expect(formatLength(25.4, "in")).toBe('1"');
    expect(formatLength(19.05, "in")).toBe('3/4"');
    expect(formatLength(41.275, "in")).toBe('1 5/8"');
    expect(formatLength(-12.7, "in")).toBe('-1/2"');
  });
});

describe("parseLength", () => {
  it("reads metric numbers with either decimal separator", () => {
    expect(parseLength("720", "mm")).toBe(720);
    expect(parseLength("72,5", "cm")).toBe(725);
  });

  it("reads inch fractions", () => {
    expect(parseLength('1 1/2"', "in")).toBeCloseTo(38.1);
    expect(parseLength("3/4", "in")).toBeCloseTo(19.05);
  });

  it("rejects nonsense", () => {
    expect(parseLength("", "mm")).toBeUndefined();
    expect(parseLength("abc", "mm")).toBeUndefined();
    expect(parseLength("1/0", "in")).toBeUndefined();
    expect(parseLength("1 2", "mm")).toBeUndefined();
  });
});
