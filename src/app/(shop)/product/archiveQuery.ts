import type { Prisma } from "@prisma/client";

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

/**
 * The query string after changing the search or sort. Other filters (category,
 * material, color) are kept; `page` is dropped because the results changed.
 */
export function archiveQuery(current: string, { search, sort }: { search: string; sort: string }): string {
    const next = new URLSearchParams(current);
    if (search) next.set("search", search); else next.delete("search");
    if (sort) next.set("sort", sort); else next.delete("sort");
    next.delete("page");
    return next.toString();
}
