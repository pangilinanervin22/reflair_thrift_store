import { describe, expect, it } from "vitest";
import { LOGIN_LIMITS, clientIp, loginErrorMessage, tooManyAttempts } from "./loginLimits";

describe("LOGIN_LIMITS", () => {
    it("keeps one visitor from using up an account's whole allowance", () => {
        const { pair, account } = LOGIN_LIMITS;
        // Windows are fixed, so an account window can overlap one extra pair window
        const fromOneVisitor = pair.max * (account.windowMs / pair.windowMs + 1);
        expect(fromOneVisitor).toBeLessThan(account.max);
    });
});

describe("clientIp", () => {
    it("reads the visitor's address", () => {
        expect(clientIp({ "x-forwarded-for": "203.0.113.7" })).toBe("203.0.113.7");
        expect(clientIp({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1" })).toBe("203.0.113.7");
    });

    it("falls back to one shared bucket rather than no limit", () => {
        for (const headers of [undefined, {}, { "x-forwarded-for": "" }, { "x-forwarded-for": 1 }]) {
            expect(clientIp(headers)).toBe("unknown");
        }
    });
});

describe("loginErrorMessage", () => {
    const now = new Date("2026-12-30T04:00:00Z");
    const after = (seconds: number) => loginErrorMessage(tooManyAttempts(new Date(now.getTime() + seconds * 1000), now));

    it("says how long to wait, rounded up", () => {
        expect(after(15 * 60)).toBe("Too many sign-in attempts. Try again in 15 minutes.");
        expect(after(61)).toBe("Too many sign-in attempts. Try again in 2 minutes.");
        expect(after(20)).toBe("Too many sign-in attempts. Try again in 1 minute.");
        expect(after(-5)).toBe("Too many sign-in attempts. Try again in 1 minute.");
    });

    it("stays generic for everything else", () => {
        for (const error of [undefined, null, "", "CredentialsSignin", "TooManyAttempts", "TooManyAttempts:soon", "TooManyAttempts:-1"]) {
            expect(loginErrorMessage(error)).toBe("Invalid email or password");
        }
    });
});
