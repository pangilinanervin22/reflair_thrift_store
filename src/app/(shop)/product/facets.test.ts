import { describe, expect, it } from "vitest";
import { facetLabel, facetOptions, facetTags, facetWhere, matchesFacets } from "./facets";

const rows = [
    { size: "small", color: "black", material: "cotton" },
    { size: "medium ", color: "black-white", material: " leather" },
    { size: "Large", color: "light blue", material: "Canvas" },
    { size: "42", color: "White", material: "canvas" },
    { size: "38", color: "off-white", material: "canvas" },
];

const values = (options: { value: string; count: number }[]) => options.map(({ value, count }) => value + ":" + count);

describe("facetTags", () => {
    it("ignores capitals and stray spaces", () => {
        expect(facetTags("size", "medium ")).toEqual(["medium"]);
        expect(facetTags("material", " Leather")).toEqual(["leather"]);
        expect(facetTags("material", "  ")).toEqual([]);
    });

    it("files a colour under each base colour, without the shade", () => {
        expect(facetTags("color", "black-white")).toEqual(["black", "white"]);
        expect(facetTags("color", "green blue")).toEqual(["green", "blue"]);
        expect(facetTags("color", "Light Blue")).toEqual(["blue"]);
        expect(facetTags("color", "off-white")).toEqual(["white"]);
        expect(facetTags("color", "Grey")).toEqual(["gray"]);
        expect(facetTags("color", "dark")).toEqual(["dark"]);
    });
});

describe("facetWhere", () => {
    it("asks for the spellings that are actually stored", () => {
        expect(facetWhere(rows, { color: "white", material: "canvas" })).toEqual({
            color: { in: ["black-white", "White", "off-white"] },
            material: { in: ["Canvas", "canvas"] },
        });
    });

    it("leaves unselected filters out and finds nothing for an unknown value", () => {
        expect(facetWhere(rows, {})).toEqual({});
        expect(facetWhere(rows, { size: "huge" })).toEqual({ size: { in: [] } });
    });

    it("selects the same pieces as matchesFacets", () => {
        const selection = { color: "white", material: "canvas" };
        const where = facetWhere(rows, selection);
        const byQuery = rows.filter((row) => where.color?.in.includes(row.color) && where.material?.in.includes(row.material));
        expect(byQuery).toEqual(rows.filter((row) => matchesFacets(row, selection)));
    });
});

describe("facetOptions", () => {
    it("lists sizes from small to large, shoe sizes after them", () => {
        expect(values(facetOptions(rows).size)).toEqual(["small:1", "medium:1", "large:1", "38:1", "42:1"]);
    });

    it("counts what each choice would show given the other filters", () => {
        const options = facetOptions(rows, { material: "canvas" });
        expect(values(options.color)).toEqual(["blue:1", "white:2"]);
        // its own filter doesn't narrow it, so it can be switched
        expect(values(options.material)).toEqual(["canvas:3", "cotton:1", "leather:1"]);
    });

    it("keeps the active choice even when nothing matches", () => {
        expect(values(facetOptions(rows, { size: "small", color: "blue" }).color)).toEqual(["black:1", "blue:0"]);
    });
});

describe("facetLabel", () => {
    it("capitalises words and upper-cases letter sizes", () => {
        expect(facetLabel("black")).toBe("Black");
        expect(facetLabel("xl")).toBe("XL");
        expect(facetLabel("m")).toBe("M");
        expect(facetLabel("42")).toBe("42");
        expect(facetLabel("small")).toBe("Small");
    });
});
