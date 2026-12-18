import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { api } from '../lib/api'

const fetchTasks = (teamId) => api.get(`/teams/${teamId}/tasks`).then((r) => r.data)
const tasksKey = (teamId) => ['tasks', Number(teamId)]

export const useTasks = (teamId, enabled = true) =>
  useQuery({ queryKey: tasksKey(teamId), queryFn: () => fetchTasks(teamId), enabled: !!teamId && enabled })

// Tasks of every team the user belongs to (the cache is shared with the board).
export function useAllTasks(teams) {
  const list = teams ?? []
  const results = useQueries({
    queries: list.map((t) => ({ queryKey: tasksKey(t.id), queryFn: () => fetchTasks(t.id) })),
  })
  const loading = results.some((r) => r.isLoading)
  const signature = results.map((r) => r.dataUpdatedAt).join(',')
  const tasks = useMemo(
    () => results.flatMap((r, i) => (r.data ?? []).map((task) => ({ ...task, teamId: list[i].id, teamName: list[i].name }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signature, list.length],
  )
  return { tasks, loading }
}

export function useCreateTask(teamId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => api.post(`/teams/${teamId}/tasks`, body).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(teamId) }),
  })
}

export function useUpdateTask(teamId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }) => api.put(`/tasks/${id}`, body).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(teamId) }),
  })
}

export function useDeleteTask(teamId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => api.delete(`/tasks/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(teamId) }),
  })
}

// Status change with an optimistic update; rolled back if the API refuses (403 etc.).
export function useMoveTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, id, status }) =>
      api.patch(`/tasks/${id}/status`, { status }).then((r) => r.data),
    onMutate: async ({ teamId, id, status }) => {
      const key = tasksKey(teamId)
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData(key)
      qc.setQueryData(key, (old) => old?.map((t) => (t.id === id ? { ...t, status } : t)))
      return { previous, key }
    },
    onError: (_e, _v, ctx) => ctx && qc.setQueryData(ctx.key, ctx.previous),
    onSettled: (_d, _e, v) => qc.invalidateQueries({ queryKey: tasksKey(v.teamId) }),
  })
}
