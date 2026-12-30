// Size / colour / material filters for the archive. Pure and shared by the
// server pages and the toolbar (a client component).
//
// The three fields are free text in the admin, so the same thing is spelled in
// several ways ("Large", "medium ", "light blue"). Every stored value is mapped
// to tidy tags; shoppers filter by tag and the query gets the stored spellings.

export const FACETS = ["size", "color", "material"] as const;
export type Facet = (typeof FACETS)[number];
export type FacetRow = Record<Facet, string>;
export type FacetSelection = Partial<Record<Facet, string>>;

export interface FacetOption {
    value: string;
    label: string;
    /** Pieces this option would show, given the other active filters */
    count: number;
}

const SHADES = new Set(["light", "dark", "off"]);
const SIZE_ORDER = ["xxs", "xs", "s", "small", "m", "medium", "l", "large", "xl", "xxl"];

/**
 * The tags a stored value is filed under. A colour has one per base colour:
 * "black-white" is found under black and under white, "light blue" under blue.
 */
export function facetTags(facet: Facet, stored: string): string[] {
    const tidy = stored.trim().toLowerCase().replace(/\s+/g, " ");
    if (!tidy) return [];
    if (facet !== "color") return [tidy];

    const words = tidy.split(/[^a-z]+/).filter(Boolean).map((word) => (word === "grey" ? "gray" : word));
    const colors = words.filter((word) => !SHADES.has(word));
    return [...new Set(colors.length > 0 ? colors : words)];
}

/** Does a piece match every selected filter (leaving out `except`)? */
export function matchesFacets(row: FacetRow, selection: FacetSelection, except?: Facet): boolean {
    return FACETS.every((facet) => {
        const selected = selection[facet];
        return !selected || facet === except || facetTags(facet, row[facet]).includes(selected);
    });
}

/** The stored spellings behind each selected tag, as a Prisma `where` fragment. */
export function facetWhere(rows: readonly FacetRow[], selection: FacetSelection): Partial<Record<Facet, { in: string[] }>> {
    const where: Partial<Record<Facet, { in: string[] }>> = {};
    for (const facet of FACETS) {
        const selected = selection[facet];
        if (!selected) continue;
        const stored = new Set(rows.map((row) => row[facet]));
        where[facet] = { in: [...stored].filter((value) => facetTags(facet, value).includes(selected)) };
    }
    return where;
}

/**
 * The choices for each filter. Only ones that would find something are offered,
 * plus the active one so it can always be seen and changed.
 */
export function facetOptions(rows: readonly FacetRow[], selection: FacetSelection = {}): Record<Facet, FacetOption[]> {
    const optionsFor = (facet: Facet): FacetOption[] => {
        const counts = new Map<string, number>();
        const selected = selection[facet];
        if (selected) counts.set(selected, 0);
        for (const row of rows) {
            if (!matchesFacets(row, selection, facet)) continue;
            for (const tag of facetTags(facet, row[facet])) counts.set(tag, (counts.get(tag) ?? 0) + 1);
        }
        return [...counts]
            .map(([value, count]) => ({ value, label: facetLabel(value), count }))
            .sort((a, b) => (facet === "size" ? compareSizes(a.value, b.value) : a.value.localeCompare(b.value)));
    };
    return { size: optionsFor("size"), color: optionsFor("color"), material: optionsFor("material") };
}

/** "black" → "Black", "xl" → "XL" */
export function facetLabel(value: string): string {
    return /^\d*x*[sml]$/.test(value) ? value.toUpperCase() : value.charAt(0).toUpperCase() + value.slice(1);
}

// Clothing sizes from small to large, then shoe sizes, then anything else
function compareSizes(a: string, b: string): number {
    const rank = (size: string): number => {
        const known = SIZE_ORDER.indexOf(size);
        if (known >= 0) return known;
        const number = parseFloat(size);
        return Number.isNaN(number) ? Infinity : 100 + number;
    };
    const [rankA, rankB] = [rank(a), rank(b)];
    return rankA === rankB ? a.localeCompare(b) : rankA - rankB;
}
