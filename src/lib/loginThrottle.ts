import { createHmac } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import prisma from "@/db/prisma";
import { LOGIN_LIMITS, type LoginLimit } from "./loginLimits";

// Counters live in the LoginThrottle collection, because serverless instances
// share no memory. Server only: used by `authorize` in src/db/options.ts.

// Keyed hash, so neither email addresses nor IPs are stored.
const counterId = (limit: LoginLimit, ...parts: string[]): string =>
    createHmac("sha256", process.env.NEXTAUTH_SECRET ?? "").update(JSON.stringify([limit, ...parts])).digest("hex");

const counterIds = (email: string, ip: string): Record<LoginLimit, string> => {
    const account = email.toLowerCase(); // see loginEmails: casing does not make a different account
    return {
        pair: counterId("pair", account, ip),
        ip: counterId("ip", ip),
        account: counterId("account", account),
    };
};

const CounterSchema = z.object({
    value: z.object({ count: z.number(), resetAt: z.object({ $date: z.coerce.date() }) }),
});

/**
 * Adds one attempt, starting a new window if the last one is over. Raw because
 * it has to be a single atomic step: Prisma's upsert reads first, so guesses
 * sent at the same moment could slip past the limit.
 */
async function addAttempt(limit: LoginLimit, id: string) {
    const { max, windowMs } = LOGIN_LIMITS[limit];
    const now = Date.now();
    const date = (ms: number) => ({ $date: new Date(ms).toISOString() });
    const windowOpen = { $gt: ["$resetAt", date(now)] };

    const result = await prisma.$runCommandRaw({
        findAndModify: "LoginThrottle",
        query: { _id: id },
        update: [{
            $set: {
                count: { $cond: [windowOpen, { $add: ["$count", 1] }, 1] },
                resetAt: { $cond: [windowOpen, "$resetAt", date(now + windowMs)] },
            },
        }],
        upsert: true,
        new: true,
    });

    const { count, resetAt } = CounterSchema.parse(result).value;
    return { count, retryAt: count > max ? resetAt.$date : null };
}

/**
 * Counts a sign-in attempt before the password is checked. Returns when to try
 * again if a limit is reached, otherwise null.
 */
export async function countLoginAttempt(email: string, ip: string): Promise<Date | null> {
    const ids = counterIds(email, ip);
    const [pair, visitor] = await Promise.all([addAttempt("pair", ids.pair), addAttempt("ip", ids.ip)]);

    // Once per visitor per window: drop the counters that have run out
    if (visitor.count === 1) {
        inBackground(() => prisma.loginThrottle.deleteMany({ where: { resetAt: { lt: new Date() } } }));
    }

    // A blocked visitor must not use up the account's allowance as well, or one
    // person could lock its owner out. Hence last, and not in parallel.
    const blocked = pair.retryAt ?? visitor.retryAt;
    return blocked ?? (await addAttempt("account", ids.account)).retryAt;
}

/**
 * After a correct password: forget this visitor's typos on this account, and
 * take the attempt back from the shared counters. Those are not cleared, or
 * signing in to an account of their own would give a guesser a fresh start.
 */
export function forgiveLoginAttempt(email: string, ip: string): void {
    const ids = counterIds(email, ip);
    inBackground(() => Promise.all([
        prisma.loginThrottle.deleteMany({ where: { id: ids.pair } }),
        prisma.loginThrottle.updateMany({
            where: { id: { in: [ids.ip, ids.account] } },
            data: { count: { decrement: 1 } },
        }),
    ]));
}

// Housekeeping nobody should wait for, or be refused sign-in over
function inBackground(task: () => Promise<unknown>): void {
    after(async () => {
        try {
            await task();
        } catch (error) {
            console.error("login throttle housekeeping failed", error);
        }
    });
}
