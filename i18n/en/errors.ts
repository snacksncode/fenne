/** The server's codes. `fields` has the ones that need other words in a certain field. */
export default {
  offline: 'No connection. Check the internet and try again.',
  no_internet: 'You are offline. Check your connection.',
  unreachable: 'We cannot reach Fenne. Check the internet or try again in a moment.',
  server: 'Something broke on our side. Try again in a moment.',
  session_expired: 'Your session expired. Log in again.',

  required: 'This field is required.',
  invalid: 'This value is not valid.',
  taken: 'This is already taken.',
  unauthorized: 'Log in again.',
  not_found: 'This is gone. Someone in your household may have deleted it.',
  conflict: 'Someone has just changed this. Check it and try again.',
  too_many_requests: 'Too many attempts. Try again later.',
  invalid_credentials: 'The e-mail or password is wrong.',
  last_person: 'You are the only person here, so you cannot leave this household.',
  not_host: 'Only the person who manages the household can remove others.',
  other_household: 'This change was for a household you are no longer in.',
  waiting_changes: 'Your last changes are still being sent. Try again in a moment.',

  fields: {
    email: {
      taken: 'This e-mail already has an account.',
      invalid: 'Check the e-mail address.',
      too_many_requests: 'Too many codes in a short time. Try again in an hour.',
    },
    code: { invalid: 'The code is wrong or no longer works.' },
    join_code: { invalid: 'No household has this code.' },
    current_password: { invalid: 'The current password is wrong.' },
    new_password: { invalid: 'The password needs at least 8 characters.' },
    name: { taken: 'This name is already taken.' },
    photo: { invalid: 'This photo cannot be read.', too_large: 'This photo is too large.' },
  },
};
