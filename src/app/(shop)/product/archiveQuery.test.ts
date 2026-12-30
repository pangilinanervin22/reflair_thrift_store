import { describe, expect, it } from "vitest";
import { archiveOrderBy, archiveQuery } from "./archiveQuery";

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

describe("archiveQuery", () => {
    it("sets the search and sort, and starts again from the first page", () => {
        expect(archiveQuery("page=3", { search: "denim", sort: "price_asc" })).toBe("search=denim&sort=price_asc");
    });

    it("clears them when they are empty", () => {
        expect(archiveQuery("search=denim&sort=price_asc", { search: "", sort: "" })).toBe("");
    });

    it("keeps the other filters", () => {
        expect(archiveQuery("category=men&color=black&search=denim", { search: "", sort: "" })).toBe("category=men&color=black");
    });
});
