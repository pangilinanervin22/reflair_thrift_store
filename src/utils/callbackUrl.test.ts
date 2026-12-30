import { describe, expect, it } from "vitest";
import { safeCallbackPath } from "./callbackUrl";

const ORIGIN = "https://reflair.example";

describe("safeCallbackPath", () => {
    it("keeps paths on our own site, with their query and hash", () => {
        expect(safeCallbackPath("/account/cart", ORIGIN)).toBe("/account/cart");
        expect(safeCallbackPath("/product?search=denim&page=2#top", ORIGIN)).toBe("/product?search=denim&page=2#top");
    });

    it("falls back when there is nothing usable", () => {
        expect(safeCallbackPath(null, ORIGIN)).toBe("/account");
        expect(safeCallbackPath("", ORIGIN)).toBe("/account");
        expect(safeCallbackPath("account", ORIGIN)).toBe("/account");
    });

    it.each([
        "https://example.com",
        "//example.com",
        "/\\example.com",
        "/\\/example.com",
        "/\t/example.com",
        "/\n/example.com",
        "/.//example.com",
        "/account/..//example.com",
        "javascript:alert(1)",
    ])("never leaves the site for %j", (raw) => {
        expect(safeCallbackPath(raw, ORIGIN)).toBe("/account");
    });
});
