export const events = {
  read: 'workspace:read',
  submit: 'tasks:submit',
  cancel: 'tasks:cancel',
  remove: 'tasks:remove',
  clear: 'tasks:clear',
  result: 'tasks:result',
  save: 'tasks:export',
  configure: 'workspace:settings',
  simulateFailure: 'workspace:failure',
  changed: 'workspace:changed',
} as const
