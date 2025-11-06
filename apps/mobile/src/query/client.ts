import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      gcTime: 1000 * 60 * 10, // cacheTime
      staleTime: 1000 * 5,
      refetchOnReconnect: true,
      refetchOnWindowFocus: false,
      structuralSharing: (oldData, newData) => {
        try {
          if (oldData && newData && typeof oldData === 'object' && typeof newData === 'object') {
            // shallow structural sharing for arrays/objects
            if (Array.isArray(oldData) && Array.isArray(newData)) {
              return oldData.length === newData.length ? oldData : newData;
            }
            return Object.is(oldData, newData) ? oldData : { ...(oldData as any), ...(newData as any) };
          }
        } catch {}
        return newData;
      },
    },
    mutations: {
      retry: 1,
    },
  },
});
