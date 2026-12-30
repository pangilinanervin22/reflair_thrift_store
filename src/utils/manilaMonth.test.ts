import { describe, expect, it } from "vitest";
import { manilaMonthStart } from "./manilaMonth";

const iso = (date: Date) => date.toISOString();

describe("manilaMonthStart", () => {
    it("starts the month at midnight in Manila, not in UTC", () => {
        expect(iso(manilaMonthStart(new Date("2026-08-15T04:00:00Z")))).toBe("2026-07-31T16:00:00.000Z");
    });

    it("moves to the new month as soon as Manila does", () => {
        // 23:59 on 31 Dec in Manila, then midnight on 1 Jan
        expect(iso(manilaMonthStart(new Date("2026-12-31T15:59:00Z")))).toBe("2026-11-30T16:00:00.000Z");
        expect(iso(manilaMonthStart(new Date("2026-12-31T16:00:00Z")))).toBe("2026-12-31T16:00:00.000Z");
    });

    it("steps across year boundaries", () => {
        const now = new Date("2026-12-30T09:00:00Z");
        expect(iso(manilaMonthStart(now, 1))).toBe("2026-12-31T16:00:00.000Z");
        expect(iso(manilaMonthStart(now, -11))).toBe("2025-12-31T16:00:00.000Z");
    });
});
