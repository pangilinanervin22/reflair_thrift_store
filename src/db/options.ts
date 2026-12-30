import prisma from "@/db/prisma";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import type { Account } from "@prisma/client";
import type { NextAuthOptions } from "next-auth";
import { LoginSchema, loginEmails } from "@/lib/schemas/account";
import { clientIp, tooManyAttempts } from "@/lib/loginLimits";
import { countLoginAttempt, forgiveLoginAttempt } from "@/lib/loginThrottle";

async function findLoginAccount(email: string): Promise<Account | null> {
    for (const candidate of loginEmails(email)) {
        const account = await prisma.account.findUnique({ where: { email: candidate } });
        if (account) return account;
    }
    return null;
}

export const authOptions: NextAuthOptions = {
    secret: process.env.NEXTAUTH_SECRET,
    session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
    // next-auth's own redirects land on our login page instead of its default UI
    pages: { signIn: "/login", error: "/login" },
    providers: [
        CredentialsProvider({
            id: "credentials",
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials, req) {
                const parsed = LoginSchema.safeParse(credentials);
                if (!parsed.success) return null;
                const { email, password } = parsed.data;
                const ip = clientIp(req.headers);
                let retryAt: Date | null;

                try {
                    let user: Account | null;
                    [retryAt, user] = await Promise.all([countLoginAttempt(email, ip), findLoginAccount(email)]);

                    if (!retryAt) {
                        if (!user) return null;

                        const passwordsMatch = await bcrypt.compare(password, user.password);
                        if (!passwordsMatch) return null;

                        forgiveLoginAttempt(email, ip);
                        return { id: user.id, name: user.name, email: user.email, role: user.role };
                    }
                } catch (error) {
                    // Never surface a database error through the sign-in flow
                    console.error("authorize failed", error);
                    return null;
                }

                // Same answer whether or not the account exists or the password was right.
                // Thrown, because that is how next-auth passes a reason to the form.
                throw new Error(tooManyAttempts(retryAt));
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            // `user` is only present on sign-in. The role stored here is a UI
            // hint; server actions re-read it from the database (src/lib/auth.ts).
            if (user) {
                token.id = user.id;
                token.role = user.role;
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id ?? token.sub ?? "";
                session.user.role = token.role ?? "customer";
            }
            return session;
        },
    },
};
