import type { Prisma } from "@prisma/client";
import { facetTags } from "./facets";

// Type-only Prisma import: SortProduct (a client component) shares this module.

/**
 * Database order for a `?sort=` value. Every order ends with the unique id:
 * many pieces share a price, and without a tiebreaker MongoDB may return equal
 * rows in a different order per page — one piece shows twice, another never.
 */
export function archiveOrderBy(sort: string | undefined): Prisma.ProductOrderByWithRelationInput[] {
    switch (sort) {
        case "price_asc":
            return [{ price: "asc" }, { id: "desc" }];
        case "price_desc":
            return [{ price: "desc" }, { id: "desc" }];
        case "name_asc":
            return [{ name: "asc" }, { id: "desc" }];
        case "name_desc":
            return [{ name: "desc" }, { id: "desc" }];
        default:
            // "Featured" = newest first
            return [{ createdAt: "desc" }, { id: "desc" }];
    }
}

export const FILTER_KEYS = ["search", "sort", "category", "size", "color", "material"] as const;
export type Filters = Record<(typeof FILTER_KEYS)[number], string>;

/** The active filters, read from the URL ("" = not set) and tidied so they match the options on offer. */
export function readFilters(get: (key: string) => string | null | undefined): Filters {
    return {
        search: get("search")?.trim() ?? "",
        sort: get("sort") ?? "",
        category: get("category") ?? "",
        size: facetTags("size", get("size") ?? "")[0] ?? "",
        color: facetTags("color", get("color") ?? "")[0] ?? "",
        material: facetTags("material", get("material") ?? "")[0] ?? "",
    };
}

/** The archive URL for a set of filters. No `page`: other filters mean other results. */
export function archiveHref(filters: Filters): string {
    const params = new URLSearchParams();
    for (const key of FILTER_KEYS) if (filters[key]) params.set(key, filters[key]);
    const query = params.toString();
    return query ? "/product?" + query : "/product";
}
