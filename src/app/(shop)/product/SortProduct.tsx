'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import style from './SortPorduct.module.scss'
import { FILTER_KEYS, archiveHref, readFilters, type Filters } from './archiveQuery'
import { FACETS, facetLabel, type Facet, type FacetOption } from './facets'
import { PRODUCT_CATEGORIES } from '@/lib/constants'

const SEARCH_DELAY = 500;
const FACET_LABEL: Record<Facet, string> = { size: 'Size', color: 'Colour', material: 'Material' };

const sameFilters = (a: Filters, b: Filters) => FILTER_KEYS.every((key) => a[key] === b[key]);

interface Props {
    options: Record<Facet, FacetOption[]>;
}

// Search, sort and filters of the archive. The URL is the source of truth:
// changing a field rewrites it from the event handlers, and when it changes any
// other way (a nav link, "Clear filters", the back button) the fields follow it.
// It is a real GET form, so it also works before the page has hydrated.
export default function SortProduct({ options }: Props) {
    const params = useSearchParams();
    const router = useRouter();
    const url = readFilters((key) => params.get(key));

    const formRef = React.useRef<HTMLFormElement>(null);
    const debounceTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    // What this component last put in the URL — tells our own navigation apart
    // from someone else's, so a slow response never overwrites newer input.
    const requested = React.useRef(url);

    const cancelPending = () => {
        if (debounceTimer.current) clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
    };

    // Every field is read at once, so picking a second filter while the first
    // is still loading never drops the first.
    const apply = () => {
        cancelPending();
        if (!formRef.current) return;
        const form = new FormData(formRef.current);
        const next = readFilters((key) => String(form.get(key) ?? ''));
        if (sameFilters(next, requested.current)) return;

        requested.current = next;
        router.replace(archiveHref(next), { scroll: false });
    };

    const handleSearchChange = () => {
        cancelPending();
        debounceTimer.current = setTimeout(apply, SEARCH_DELAY);
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        apply();
    };

    React.useEffect(() => cancelPending, []);

    React.useEffect(() => {
        const current = readFilters((key) => params.get(key));
        if (sameFilters(current, requested.current)) return;

        cancelPending();
        requested.current = current;
        for (const key of FILTER_KEYS) {
            const field = formRef.current?.elements.namedItem(key);
            if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = current[key];
        }
    }, [params]);

    const isFiltered = FILTER_KEYS.some((key) => key !== 'sort' && url[key]);

    return (
        <form ref={formRef} className={style.sort_product} action="/product" role="search" onSubmit={handleSubmit}>
            <div className={style.search_field}>
                <label htmlFor="archive-search">Search</label>
                <input
                    id="archive-search"
                    name="search"
                    type="search"
                    placeholder="Search the archive…"
                    defaultValue={url.search}
                    onChange={handleSearchChange}
                />
            </div>
            <div className={style.sort_field}>
                <label htmlFor="archive-sort">Sort</label>
                <select id="archive-sort" name="sort" defaultValue={url.sort} onChange={apply}>
                    <option value="">Featured</option>
                    <option value="price_asc">Price (Low to High)</option>
                    <option value="price_desc">Price (High to Low)</option>
                    <option value="name_asc">Name (A to Z)</option>
                    <option value="name_desc">Name (Z to A)</option>
                </select>
            </div>
            <div className={style.filters}>
                <div className={style.filter_field}>
                    <label htmlFor="archive-category">Category</label>
                    <select id="archive-category" name="category" defaultValue={url.category} onChange={apply}>
                        <option value="">All</option>
                        {PRODUCT_CATEGORIES.map((category) => (
                            <option key={category} value={category}>{facetLabel(category)}</option>
                        ))}
                    </select>
                </div>
                {FACETS.map((facet) => (
                    <div className={style.filter_field} key={facet}>
                        <label htmlFor={'archive-' + facet}>{FACET_LABEL[facet]}</label>
                        <select id={'archive-' + facet} name={facet} defaultValue={url[facet]} onChange={apply}>
                            <option value="">Any</option>
                            {options[facet].map((option) => (
                                <option key={option.value} value={option.value}>{option.label} ({option.count})</option>
                            ))}
                        </select>
                    </div>
                ))}
                {isFiltered && (
                    <Link className={style.clear} scroll={false}
                        href={archiveHref({ search: '', sort: url.sort, category: '', size: '', color: '', material: '' })}>
                        Clear filters
                    </Link>
                )}
            </div>
        </form>
    )
}
