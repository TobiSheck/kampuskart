import { queryOptions } from "@tanstack/react-query";

import { getCampusCatalog, getProduct, getUniversities } from "./catalog.functions";

export const universitiesQuery = queryOptions({
  queryKey: ["universities"],
  queryFn: () => getUniversities(),
  staleTime: 60_000,
});

export const catalogQuery = (universityId: string | null) =>
  queryOptions({
    queryKey: ["catalog", universityId],
    queryFn: () => getCampusCatalog({ data: { universityId } }),
    staleTime: 30_000,
  });

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["product", id],
    queryFn: () => getProduct({ data: { id } }),
    staleTime: 30_000,
  });
