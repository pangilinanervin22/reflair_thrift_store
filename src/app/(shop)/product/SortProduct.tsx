'use client'

import React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import style from './SortPorduct.module.scss'
import { archiveQuery } from './archiveQuery'

const SEARCH_DELAY = 500;

// The URL is the source of truth. Typing or picking a sort rewrites it from the
// event handlers; when it changes any other way (a nav link, "Continue
// shopping", the back button) the fields follow it.
export default function SortProduct() {
    const params = useSearchParams();
    const pathname = usePathname();
    const router = useRouter();

    const urlSearch = params.get('search') ?? '';
    const urlSort = params.get('sort') ?? '';

    const searchRef = React.useRef<HTMLInputElement>(null);
    const sortRef = React.useRef<HTMLSelectElement>(null);
    const debounceTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    // What this component last put in the URL — tells our own navigation apart
    // from someone else's, so a slow response never overwrites newer typing.
    const requested = React.useRef({ search: urlSearch, sort: urlSort });

    const cancelPending = () => {
        if (debounceTimer.current) clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
    };

    const apply = () => {
        cancelPending();
        const search = searchRef.current?.value ?? '';
        const sort = sortRef.current?.value ?? '';
        if (search === requested.current.search && sort === requested.current.sort) return;

        requested.current = { search, sort };
        const query = archiveQuery(window.location.search, { search, sort });
        router.replace(query ? pathname + '?' + query : pathname);
    };

    const handleSearchChange = () => {
        cancelPending();
        debounceTimer.current = setTimeout(apply, SEARCH_DELAY);
    };

    React.useEffect(() => cancelPending, []);

    React.useEffect(() => {
        if (urlSearch === requested.current.search && urlSort === requested.current.sort) return;

        cancelPending();
        requested.current = { search: urlSearch, sort: urlSort };
        if (searchRef.current) searchRef.current.value = urlSearch;
        if (sortRef.current) sortRef.current.value = urlSort;
    }, [urlSearch, urlSort]);

    return (
        <div className={style.sort_product}>
            <div className={style.search_field}>
                <label htmlFor="archive-search">Search</label>
                <input
                    ref={searchRef}
                    id="archive-search"
                    type="search"
                    placeholder="Search the archive…"
                    defaultValue={urlSearch}
                    onChange={handleSearchChange}
                />
            </div>
            <div className={style.sort_field}>
                <label htmlFor="archive-sort">Sort</label>
                <select ref={sortRef} id="archive-sort" defaultValue={urlSort} onChange={apply}>
                    <option value="">Featured</option>
                    <option value="price_asc">Price (Low to High)</option>
                    <option value="price_desc">Price (High to Low)</option>
                    <option value="name_asc">Name (A to Z)</option>
                    <option value="name_desc">Name (Z to A)</option>
                </select>
            </div>
        </div>
    )
}
