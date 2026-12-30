import prisma from "@/db/prisma";
import style from "./page.module.scss";
import { Product } from "./Product";
import SortProduct from "./SortProduct";
import { FILTER_KEYS, archiveHref, archiveOrderBy, readFilters } from "./archiveQuery";
import { FACETS, facetOptions, facetWhere, matchesFacets } from "./facets";
import { Prisma } from "@prisma/client";
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

const PAGE_SIZE = 24;

// A repeated query param (?search=a&search=b) arrives as an array — take the first.
const first = (value: string | string[] | undefined): string | undefined =>
  (Array.isArray(value) ? value[0] : value) || undefined;

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const search = first(params.search)?.trim();
  const filtered = [...FILTER_KEYS, "page"].some((key) => first(params[key]));
  return {
    title: search ? "Search: " + search : "All pieces",
    description: "Every piece currently in the ReFlair archive — one of each, sourced once and sold once.",
    alternates: { canonical: "/product" },
    // Filtered and paged views are variations of one page; keep the index on the canonical
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductAllPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const filters = readFilters((key) => first(params[key]));
  const { search, category } = filters;
  const page = Math.max(1, parseInt(first(params.page) ?? "1", 10) || 1);

  const contains = (value: string): Prisma.StringFilter => ({ contains: value, mode: "insensitive" });
  const inScope: Prisma.ProductWhereInput = {
    order: null, // sold pieces leave the archive
    ...(category ? { category } : {}),
    ...(search ? { OR: [{ name: contains(search) }, { material: contains(search) }, { color: contains(search) }] } : {}),
  };

  // One small row per piece in scope: feeds the filter options, their counts and
  // the total. The listing only has to wait for it when such a filter is active.
  const facetRowsQuery = prisma.product.findMany({ where: inScope, select: { size: true, color: true, material: true } });
  const where = FACETS.some((facet) => filters[facet])
    ? { ...inScope, ...facetWhere(await facetRowsQuery, filters) }
    : inScope;

  const [facetRows, products] = await Promise.all([
    facetRowsQuery,
    prisma.product.findMany({
      where,
      orderBy: archiveOrderBy(filters.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const total = facetRows.filter((row) => matchesFacets(row, filters)).length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Pager links keep every filter and only change `page`
  const pageHref = (target: number) => {
    const href = archiveHref(filters);
    return target > 1 ? href + (href.includes("?") ? "&" : "?") + "page=" + target : href;
  };

  return (
    <section className={style.product_section}>
      <header className={style.page_head}>
        <p className={style.eyebrow}>The Archive</p>
        <h1>All pieces</h1>
        <p className={style.count} role="status">
          {total} {total === 1 ? "piece" : "pieces"}
        </p>
      </header>
      <Suspense fallback={null}>
        <SortProduct options={facetOptions(facetRows, filters)} />
      </Suspense>
      <div className={style.product_container}>
        {products.length ? products.map((product, i) => (
          <Product key={product.id} product={product} eager={i < 4} priority={i < 2} />
        )) :
          <div className={style.no_item}>
            <p className={style.eyebrow}>Nothing found</p>
            <h2>The archive holds no such piece.</h2>
            <p>Try fewer filters, or a more general search.</p>
            <Link href="/product" className={style.back_button}>Continue shopping</Link>
          </div>}
      </div>
      {totalPages > 1 && (
        <nav className={style.pager} aria-label="Pagination">
          {page > 1
            ? <Link href={pageHref(page - 1)} className={style.pager_link}>← Previous</Link>
            : <span className={style.pager_link} aria-disabled="true">← Previous</span>}
          <span className={style.pager_info}>Page {page} of {totalPages}</span>
          {page < totalPages
            ? <Link href={pageHref(page + 1)} className={style.pager_link}>Next →</Link>
            : <span className={style.pager_link} aria-disabled="true">Next →</span>}
        </nav>
      )}
    </section>
  );
}
