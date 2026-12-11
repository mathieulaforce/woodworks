import { describe, expect, it } from "vitest";
import { describeWindow, isOverdue, localDate, upcomingSlots } from "./availability";
import type { AvailabilityWindow, Loan } from "./domain";

const cnc = (weekday: number, startTime: string, endTime: string): AvailabilityWindow => ({
  id: `${weekday}-${startTime}`,
  workspaceId: "ws",
  assetId: "cnc",
  weekday,
  startTime,
  endTime,
});

describe("upcomingSlots", () => {
  // Wednesday 2026-12-09 at 19:00 local time.
  const now = new Date(2026, 11, 9, 19, 0);
  const windows = [cnc(2, "18:00", "21:00"), cnc(3, "18:00", "21:00"), cnc(6, "09:00", "12:00")];

  it("includes a slot under way, then the next ones in order", () => {
    const slots = upcomingSlots(windows, now, 4);
    expect(slots.map((s) => localDate(s.start) + " " + s.window.startTime)).toEqual([
      "2026-12-09 18:00",
      "2026-12-12 09:00",
      "2026-12-15 18:00",
      "2026-12-16 18:00",
    ]);
  });

  it("returns nothing without windows", () => {
    expect(upcomingSlots([], now)).toEqual([]);
  });

  it("describes a window", () => {
    expect(describeWindow(cnc(2, "18:00", "21:00"))).toBe("Tuesday 18:00–21:00");
  });
});

describe("isOverdue", () => {
  const loan: Loan = {
    id: "l",
    workspaceId: "ws",
    assetName: "Biscuit joiner",
    contactId: "c",
    direction: "lent_out",
    status: "active",
    startsOn: "2026-12-01",
    dueOn: "2026-12-10",
  };
  it("is overdue only when active and past due", () => {
    expect(isOverdue(loan, "2026-12-11")).toBe(true);
    expect(isOverdue(loan, "2026-12-10")).toBe(false);
    expect(isOverdue({ ...loan, status: "returned" }, "2026-12-11")).toBe(false);
    expect(isOverdue({ ...loan, dueOn: undefined }, "2026-12-11")).toBe(false);
  });
});
