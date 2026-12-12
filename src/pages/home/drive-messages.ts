import type { DriveProblem } from '@/stores/drive-backup'

export const lastCloudUpdateLabel = 'Last cloud update'

export const syncChangeNotice = 'When this device syncs, these changes may also affect your other connected devices.'

export const driveProblems: Record<DriveProblem, string> = {
  'file-changed': 'C2Tab couldn’t find the previous sync file in Google Drive. Your bookmarks and settings are still on this device.',
  'auth': 'Google Drive authorization is required.',
  'busy': 'The data changed during sync. Try again.',
  'config': 'Google Drive is not configured for this site.',
  'network': 'Could not reach Google Drive.',
  'invalid': 'The Drive file is not a valid C2Tab sync file.',
  'storage': 'Could not read or save your local data.',
}
