import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { revalidatePath } from "next/cache";
import { expect, it, vi } from "vitest";
import { revalidateStorefront } from "./revalidateStorefront";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

// With a type argument, revalidatePath matches the page FILE — route groups
// included. A path without its "(shop)" is silently ignored, so sold pieces
// would keep their "Add to bag" page forever.
it("names real page files, so the product pages are actually refreshed", () => {
    revalidateStorefront();

    const typed = vi.mocked(revalidatePath).mock.calls.filter(([, type]) => type !== undefined);
    expect(typed.map(([path]) => path)).toContain("/(shop)/product/[slug]");
    for (const [path, type] of typed) {
        const file = fileURLToPath(new URL("../app" + path + "/" + type + ".tsx", import.meta.url));
        expect(existsSync(file), file).toBe(true);
    }
});
