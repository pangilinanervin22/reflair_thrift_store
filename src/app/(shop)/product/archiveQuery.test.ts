import { describe, expect, it } from "vitest";
import { archiveHref, archiveOrderBy, readFilters } from "./archiveQuery";

describe("archiveOrderBy", () => {
    it("sorts by the requested field first", () => {
        expect(archiveOrderBy("price_asc")[0]).toEqual({ price: "asc" });
        expect(archiveOrderBy("price_desc")[0]).toEqual({ price: "desc" });
        expect(archiveOrderBy("name_asc")[0]).toEqual({ name: "asc" });
        expect(archiveOrderBy("name_desc")[0]).toEqual({ name: "desc" });
    });

    it("falls back to newest first", () => {
        expect(archiveOrderBy(undefined)[0]).toEqual({ createdAt: "desc" });
        expect(archiveOrderBy("nonsense")[0]).toEqual({ createdAt: "desc" });
    });

    it("always ends with the unique id so paging is stable", () => {
        for (const sort of [undefined, "price_asc", "price_desc", "name_asc", "name_desc"])
            expect(archiveOrderBy(sort).at(-1)).toEqual({ id: "desc" });
    });
});

const read = (query: string) => {
    const params = new URLSearchParams(query);
    return readFilters((key) => params.get(key));
};

describe("readFilters", () => {
    it("reads what is set and leaves the rest empty", () => {
        expect(read("search=denim&sort=price_asc&category=men")).toEqual({
            search: "denim", sort: "price_asc", category: "men", size: "", color: "", material: "",
        });
    });

    it("tidies hand-written values so they match the options", () => {
        const filters = read("search=+denim+&size=Medium+&color=Light+Blue&material=CANVAS");
        expect([filters.search, filters.size, filters.color, filters.material]).toEqual(["denim", "medium", "blue", "canvas"]);
    });
});

describe("archiveHref", () => {
    it("round-trips the filters and drops the page", () => {
        expect(archiveHref(read("page=3&color=black&search=denim&size=small"))).toBe("/product?search=denim&size=small&color=black");
    });

    it("is the plain archive when nothing is set", () => {
        expect(archiveHref(read("page=2&size=&color="))).toBe("/product");
    });
});
