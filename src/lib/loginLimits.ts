// Sign-in throttling rules and wording. Pure and client-safe: both login forms
// use loginErrorMessage; the counting itself is in loginThrottle.ts.

const MINUTE = 60_000;

/** Attempts allowed per window. A successful sign-in does not use one up. */
export const LOGIN_LIMITS = {
    /** One visitor on one account: stops plain password guessing. */
    pair: { max: 5, windowMs: 15 * MINUTE },
    /** One visitor across accounts. Roomy, because phones on the same network can share an IP. */
    ip: { max: 30, windowMs: 15 * MINUTE },
    /**
     * One account across visitors: stops guessing spread over many IPs. Far above
     * what one IP can add (20 an hour), so one person cannot lock an account's
     * owner out.
     */
    account: { max: 100, windowMs: 60 * MINUTE },
} as const;

export type LoginLimit = keyof typeof LOGIN_LIMITS;

/**
 * The visitor's address. Vercel overwrites x-forwarded-for, so it cannot be
 * faked there; behind another proxy this would need that proxy's own header.
 */
export function clientIp(headers: Record<string, unknown> | undefined): string {
    const forwarded = headers?.["x-forwarded-for"];
    return (typeof forwarded === "string" && forwarded.split(",")[0].trim()) || "unknown";
}

const TOO_MANY = "TooManyAttempts";

/** Error code thrown from `authorize`; next-auth hands it to the form as `res.error`. */
export const tooManyAttempts = (retryAt: Date, now = new Date()): string =>
    `${TOO_MANY}:${Math.max(1, Math.ceil((retryAt.getTime() - now.getTime()) / MINUTE))}`;

export function loginErrorMessage(error: string | null | undefined): string {
    const [code, value] = (error ?? "").split(":");
    const minutes = Number(value);
    if (code === TOO_MANY && Number.isInteger(minutes) && minutes > 0) {
        return `Too many sign-in attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
    }
    // One generic message — never reveal whether the email exists
    return "Invalid email or password";
}
