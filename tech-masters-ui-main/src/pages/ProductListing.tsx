import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Grid3X3, List, ChevronDown, Loader2, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Badge } from '@/components/ui/badge';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ProductCard } from '@/components/product/ProductCard';
import { useSearch } from '@/context/AppContext';
import { useCategories, useProductsList } from '@/hooks/useProductQueries';
import { mapApiProductToCard } from '@/lib/productMapping';

const SLIDER_MAX = 100_000;
const PAGE_SIZE = 24;

const ProductListing = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { query, setQuery } = useSearch();

  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const urlQ = searchParams.get('q') || '';
  const sortBy = searchParams.get('sort') || 'popular';
  const categorySingle = searchParams.get('category') || '';
  const catsParam = searchParams.get('cats') || '';
  const minPriceUrl = searchParams.get('minPrice');
  const maxPriceUrl = searchParams.get('maxPrice');
  const stockUrl = searchParams.get('stock') === 'in_stock' ? 'in_stock' : 'all';
  const minRatingUrl = Math.max(0, parseInt(searchParams.get('minRating') || '0', 10));

  const [draftPriceRange, setDraftPriceRange] = useState<[number, number]>([0, SLIDER_MAX]);

  useEffect(() => {
    if (query.trim() && !urlQ) {
      setSearchParams(
        (prev) => {
          const n = new URLSearchParams(prev);
          n.set('q', query.trim());
          n.delete('page');
          return n;
        },
        { replace: true }
      );
    }
  }, [query, urlQ, setSearchParams]);

  const listParams = useMemo(() => {
    const p: Record<string, unknown> = {
      page,
      limit: PAGE_SIZE,
      sort: sortBy,
    };
    if (urlQ) p.q = urlQ;
    if (catsParam) p.categories = catsParam;
    else if (categorySingle) p.category = categorySingle;
    if (minPriceUrl) p.minPrice = Number(minPriceUrl);
    if (maxPriceUrl) p.maxPrice = Number(maxPriceUrl);
    if (stockUrl === 'in_stock') p.inStock = true;
    if (minRatingUrl > 0) p.minRating = minRatingUrl;
    return p;
  }, [
    page,
    sortBy,
    urlQ,
    categorySingle,
    catsParam,
    minPriceUrl,
    maxPriceUrl,
    stockUrl,
    minRatingUrl,
  ]);

  const { data, isPending, isError, error } = useProductsList(listParams);

  const { data: categoryRows = [] } = useCategories();

  const categories = useMemo(
    () =>
      categoryRows.map((c) => ({
        id: c.name,
        name: c.name,
        slug: c.name,
        productCount: c.count,
      })),
    [categoryRows]
  );

  const priceRange: [number, number] = useMemo(() => {
    const lo = minPriceUrl ? Number(minPriceUrl) : 0;
    const hi = maxPriceUrl ? Number(maxPriceUrl) : SLIDER_MAX;
    if (Number.isNaN(lo) || Number.isNaN(hi)) return [0, SLIDER_MAX];
    return [lo, hi];
  }, [minPriceUrl, maxPriceUrl]);

  useEffect(() => {
    setDraftPriceRange(priceRange);
  }, [priceRange[0], priceRange[1]]);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const patchSearchParams = useCallback(
    (patch: Record<string, string | null | undefined>, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const n = new URLSearchParams(prev);
          if (resetPage && !Object.prototype.hasOwnProperty.call(patch, 'page')) {
            n.delete('page');
          }
          Object.entries(patch).forEach(([k, v]) => {
            if (v === null || v === undefined || v === '') n.delete(k);
            else n.set(k, v);
          });
          return n;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const commitPriceRange = () => {
    const lo = Math.min(draftPriceRange[0], draftPriceRange[1]);
    const hi = Math.max(draftPriceRange[0], draftPriceRange[1]);
    const next: Record<string, string | null> = {};
    if (lo <= 0 && hi >= SLIDER_MAX) {
      next.minPrice = null;
      next.maxPrice = null;
    } else {
      next.minPrice = String(lo);
      next.maxPrice = String(hi);
    }
    patchSearchParams(next);
  };

  const categoryFromUrl = categorySingle;
  const searchQuery = urlQ || query;

  const isCategoryChecked = (slug: string) => {
    if (catsParam) {
      return catsParam.split(',').some((c) => c.trim() === slug);
    }
    if (categoryFromUrl) return categoryFromUrl === slug;
    return false;
  };

  const toggleCategory = (slug: string) => {
    setSearchParams(
      (prev) => {
        const n = new URLSearchParams(prev);
        const set = new Set(
          (n.get('cats') || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        );
        const single = n.get('category');
        if (single && !n.get('cats')) set.add(single);

        if (set.has(slug)) set.delete(slug);
        else set.add(slug);

        n.delete('category');
        n.delete('page');
        if (set.size === 0) n.delete('cats');
        else n.set('cats', Array.from(set).join(','));
        return n;
      },
      { replace: true }
    );
  };

  const clearFilters = () => {
    setQuery('');
    setSearchParams({}, { replace: true });
    setDraftPriceRange([0, SLIDER_MAX]);
  };

  const setSortBy = (v: string) => {
    patchSearchParams({ sort: v === 'popular' ? null : v });
  };

  const products = useMemo(
    () => (data?.items ?? []).map((p) => mapApiProductToCard(p as Record<string, unknown>)),
    [data]
  );

  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;

  const setPage = (p: number) => {
    patchSearchParams({ page: p <= 1 ? null : String(p) }, false);
  };

  const setInStockOnly = (checked: boolean) => {
    patchSearchParams({ stock: checked ? 'in_stock' : null });
  };

  const FilterContent = () => (
    <div className="space-y-6 pr-2">
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex items-center justify-between w-full py-2 font-semibold">
          Categories
          <ChevronDown className="h-4 w-4" />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 pt-2">
          {categories.length > 0 ? (
            categories.map((category) => (
              <div key={category.id} className="flex items-center space-x-2">
                <Checkbox
                  id={category.slug}
                  checked={isCategoryChecked(category.slug)}
                  onCheckedChange={() => toggleCategory(category.slug)}
                />
                <label
                  htmlFor={category.slug}
                  className="text-sm cursor-pointer flex-1 flex items-center justify-between"
                >
                  <span>{category.name}</span>
                  <Badge variant="secondary" className="text-xs">
                    {category.productCount}
                  </Badge>
                </label>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">No categories found</p>
          )}
        </CollapsibleContent>
      </Collapsible>

      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex items-center justify-between w-full py-2 font-semibold">
          Price Range
          <ChevronDown className="h-4 w-4" />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 pt-2">
          <Slider
            value={draftPriceRange}
            onValueChange={(v) => setDraftPriceRange([v[0], v[1]] as [number, number])}
            onValueCommit={() => commitPriceRange()}
            min={0}
            max={SLIDER_MAX}
            step={100}
          />
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={draftPriceRange[0]}
              onChange={(e) =>
                setDraftPriceRange([Number(e.target.value), draftPriceRange[1]])
              }
              onBlur={commitPriceRange}
              onKeyDown={(e) => e.key === 'Enter' && commitPriceRange()}
              className="h-9"
            />
            <span className="text-muted-foreground">to</span>
            <Input
              type="number"
              value={draftPriceRange[1]}
              onChange={(e) =>
                setDraftPriceRange([draftPriceRange[0], Number(e.target.value)])
              }
              onBlur={commitPriceRange}
              onKeyDown={(e) => e.key === 'Enter' && commitPriceRange()}
              className="h-9"
            />
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex items-center justify-between w-full py-2 font-semibold">
          Availability
          <ChevronDown className="h-4 w-4" />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 pt-2">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="in_stock_only"
              checked={stockUrl === 'in_stock'}
              onCheckedChange={(c) => setInStockOnly(c === true)}
            />
            <label htmlFor="in_stock_only" className="text-sm cursor-pointer">
              In stock only
            </label>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Collapsible defaultOpen>
        <CollapsibleTrigger className="flex items-center justify-between w-full py-2 font-semibold">
          Minimum rating
          <ChevronDown className="h-4 w-4" />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 pt-2">
          {[0, 3, 4].map((r) => (
            <div key={r} className="flex items-center space-x-2">
              <Checkbox
                id={`rating-${r}`}
                checked={minRatingUrl === r}
                onCheckedChange={() => {
                  if (r === 0) patchSearchParams({ minRating: null });
                  else
                    patchSearchParams({
                      minRating: minRatingUrl === r ? null : String(r),
                    });
                }}
              />
              <label htmlFor={`rating-${r}`} className="text-sm cursor-pointer">
                {r === 0 ? 'Any' : `${r}+ stars`}
              </label>
            </div>
          ))}
        </CollapsibleContent>
      </Collapsible>

      <Button variant="outline" className="w-full mt-2 mb-4" onClick={clearFilters}>
        Clear All Filters
      </Button>
    </div>
  );

  const loading = isPending;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 min-h-[70vh]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">
                {categoryFromUrl && !catsParam
                  ? categories.find((c) => c.slug === categoryFromUrl)?.name ||
                    categoryFromUrl
                  : searchQuery
                    ? `Search Results for "${searchQuery}"`
                    : 'All Products'}
              </h1>
              <p className="text-muted-foreground mt-1">
                {loading ? 'Loading...' : `${total} products found`}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden">
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    Filters
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6">
                    <FilterContent />
                  </div>
                </SheetContent>
              </Sheet>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                </SelectContent>
              </Select>

              <div className="hidden sm:flex border rounded-md">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="rounded-r-none"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="rounded-l-none"
                  onClick={() => setViewMode('list')}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex gap-8">
            <aside className="hidden lg:block w-64 shrink-0">
              <div className="sticky top-24 bg-card rounded-lg border border-border/50 p-6 max-h-[calc(100vh-120px)] overflow-y-auto scrollbar-thin scrollbar-thumb-border hover:scrollbar-thumb-primary/50 transition-colors">
                <h2 className="font-semibold text-lg mb-4">Filters</h2>
                <FilterContent />
              </div>
            </aside>

            <div className="flex-1">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                  <p className="text-muted-foreground">Loading your electronics...</p>
                </div>
              ) : isError ? (
                <div className="text-center py-20 text-red-500">
                  <p>{(error as Error)?.message || 'Could not load products.'}</p>
                </div>
              ) : products.length > 0 ? (
                <>
                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'
                        : 'space-y-4'
                    }
                  >
                    {products.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                  {pages > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-2 mt-10">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                      >
                        Previous
                      </Button>
                      <span className="text-sm text-muted-foreground px-2">
                        Page {page} of {pages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= pages}
                        onClick={() => setPage(page + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-16">
                  <div className="flex justify-center mb-4">
                    <SearchX className="h-12 w-12 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No products found</h3>
                  <p className="text-muted-foreground mb-6">
                    We couldn&apos;t find anything matching your filters.
                    <br />
                    Try adjusting search or filters.
                  </p>
                  <Button variant="outline" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ProductListing;
