import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { getProjects } from '@/services/client/projects/project-service'
import type { Project } from '@/types/project'

type UseProjectsInfiniteParams = {
  search?: string
  filters?: Record<string, string | string[]>
  enabled?: boolean
  pageSize?: number
}

type GetProjectsResponse = {
  projects: Project[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export function useProjectsInfinite(params?: UseProjectsInfiniteParams) {
  const { search, filters, enabled = true, pageSize = 20 } = params || {}
  const [debouncedSearch, setDebouncedSearch] = useState(search || '')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search || '')
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const query = useInfiniteQuery<GetProjectsResponse>({
    queryKey: ['projects-infinite', { search: debouncedSearch, filters, pageSize }],
    queryFn: ({ pageParam = 1 }) =>
      getProjects({
        page: pageParam as number,
        pageSize,
        search: debouncedSearch.trim() || undefined,
        filters,
      }),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination
      return page < totalPages ? page + 1 : undefined
    },
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    enabled,
  })

  const projects = useMemo(() => {
    if (!query.data?.pages) return []
    const seen = new Set<string>()
    return query.data.pages.flatMap((page) => page.projects).filter((project) => {
      if (seen.has(project.id)) return false
      seen.add(project.id)
      return true
    })
  }, [query.data])

  return {
    projects,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isLoading: query.isLoading,
    isPending: query.isPending,
    isFetching: query.isFetching,
    error: query.error,
    fetchNextPage: query.fetchNextPage,
  }
}
