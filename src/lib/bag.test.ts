import { describe, expect, it } from "vitest";
import { splitBag } from "./bag";

const available = { id: "a", price: 500, order: null };
const alsoAvailable = { id: "b", price: 150, order: null };
const sold = { id: "c", price: 900, order: { id: "655746332bc062b459e44332" } };

describe("splitBag", () => {
    it("keeps sold pieces apart and out of the subtotal", () => {
        const bag = splitBag([available, sold, alsoAvailable]);
        expect(bag.available).toEqual([available, alsoAvailable]);
        expect(bag.sold).toEqual([sold]);
        expect(bag.subtotal).toBe(650);
    });

    it("handles an empty bag and one where everything has sold", () => {
        expect(splitBag([])).toEqual({ available: [], sold: [], subtotal: 0 });
        expect(splitBag([sold])).toEqual({ available: [], sold: [sold], subtotal: 0 });
    });
});
