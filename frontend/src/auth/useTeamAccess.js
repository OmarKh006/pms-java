import { useAuth } from './AuthContext'
import { useMyTeams, useTeam } from '../api/teams'

// Mirrors the backend rules so the UI only offers actions the API will accept.
export function useTeamAccess(teamId) {
  const { user, isAdmin } = useAuth()
  const teamQuery = useTeam(teamId)
  const mine = useMyTeams()
  const team = teamQuery.data

  const isLead = !!team && team.lead?.id === user.id
  const inTeam = !!team && (mine.data ?? []).some((t) => t.id === team.id) // lead or member
  return {
    team,
    isLoading: teamQuery.isLoading || mine.isLoading,
    error: teamQuery.error,
    access: {
      isAdmin,
      isLead,
      isMember: inTeam && !isLead,
      canViewTasks: inTeam,
      canManageTasks: isLead,
      canViewMembers: isAdmin || isLead,
      canAddMembers: isAdmin || isLead,
    },
  }
}
