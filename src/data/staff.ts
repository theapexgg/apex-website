import type { StaffMember } from '../types'

export const STAFF: StaffMember[] = [
  { name: 'MIXTRAY', role: 'Owner', group: 'Management' },
  { name: 'Tommmy', role: 'Owner', group: 'Management' },
  { name: 'Naiolix', role: 'Developer', group: 'Management' },
  { name: 'SystemLink', role: 'Developer', group: 'Management' },
  { name: 'ResetTab', role: 'Manager', group: 'Management' },
  { name: 'Eyetai', role: 'Admin', group: 'Staff' },
]

/** Case-insensitive staff lookup for player profiles. */
export function findStaff(name: string): StaffMember | undefined {
  const lower = name.trim().toLowerCase()
  if (!lower) return undefined
  return STAFF.find((s) => s.name.toLowerCase() === lower)
}
