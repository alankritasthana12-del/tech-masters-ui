import { useQuery, useQueryClient } from '@tanstack/react-query';
// @ts-ignore
import api from '@/api/axios';
import type { PaginatedProducts, CategorySummary } from '@/lib/productMapping';

export const productKeys = {
  all: ['products'] as const,
  list: (params: Record<string, unknown>) => [...productKeys.all, 'list', params] as const,
  detail: (id: string) => [...productKeys.all, 'detail', id] as const,
  categories: ['categories'] as const,
  inventory: (params: Record<string, unknown>) => [...productKeys.all, 'inventory', params] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: productKeys.categories,
    queryFn: async () => {
      const { data } = await api.get<CategorySummary[]>('/categories');
      return data;
    },
    staleTime: 60_000,
  });
}

export function useProductsList(
  params: Record<string, unknown>,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedProducts>('/products', { params });
      return data;
    },
    staleTime: 30_000,
    enabled: options?.enabled ?? true,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: productKeys.detail(id || ''),
    queryFn: async () => {
      const { data } = await api.get<Record<string, unknown>>(`/products/${id}`);
      return data;
    },
    enabled: Boolean(id),
    staleTime: 20_000,
  });
}

export function useProductsInventory(params: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: productKeys.inventory(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedProducts>('/products/inventory', { params });
      return data;
    },
    enabled,
    staleTime: 15_000,
  });
}

export function useInvalidateProductQueries() {
  const qc = useQueryClient();
  return {
    invalidateAllProducts: () => qc.invalidateQueries({ queryKey: productKeys.all }),
    invalidateProduct: (id: string) =>
      qc.invalidateQueries({ queryKey: productKeys.detail(id) }),
    invalidateCategories: () => qc.invalidateQueries({ queryKey: productKeys.categories }),
  };
}
