import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

const get = (url) => api.get(url).then((r) => r.data)

export const useMyTeams = () =>
  useQuery({ queryKey: ['teams', 'mine'], queryFn: () => get('/teams/mine') })

// ADMIN only
export const useAllTeams = (enabled = true) =>
  useQuery({ queryKey: ['teams', 'all'], queryFn: () => get('/teams'), enabled })

export const useTeam = (teamId) =>
  useQuery({
    queryKey: ['team', Number(teamId)],
    queryFn: () => get(`/teams/${teamId}`),
    enabled: !!teamId,
  })

// ADMIN or the team's LEAD only (plain members get 403)
export const useMembers = (teamId, enabled = true) =>
  useQuery({
    queryKey: ['members', Number(teamId)],
    queryFn: () => get(`/teams/${teamId}/members`),
    enabled: !!teamId && enabled,
  })

export function useCreateTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name) => api.post('/teams', { name }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teams'] }),
  })
}

export function useAssignLead(teamId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (userId) => api.put(`/teams/${teamId}/lead`, { userId }).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teams'] })
      qc.invalidateQueries({ queryKey: ['team', Number(teamId)] })
      qc.invalidateQueries({ queryKey: ['members', Number(teamId)] })
    },
  })
}

export function useAddMember(teamId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (email) => api.post(`/teams/${teamId}/members`, { email }).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members', Number(teamId)] })
      qc.invalidateQueries({ queryKey: ['teams', 'mine'] })
    },
  })
}
