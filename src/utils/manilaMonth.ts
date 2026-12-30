// The Philippines is UTC+8 all year round (no daylight saving).
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

/**
 * The instant a calendar month begins in the Philippines — `offset` months from
 * the one `now` falls in (-1 = last month, 1 = next month). Sales are reported
 * per Manila month, which starts at 16:00 UTC on the day before.
 */
export function manilaMonthStart(now: Date, offset = 0): Date {
    const manila = new Date(now.getTime() + MANILA_OFFSET_MS);
    return new Date(Date.UTC(manila.getUTCFullYear(), manila.getUTCMonth() + offset, 1) - MANILA_OFFSET_MS);
}
