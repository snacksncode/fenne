import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/contexts/session';
import { keys, refresh } from '@/data/keys';
import { api } from '@/lib/api';
import { assertNothingWaiting } from '@/lib/changes';
import { createOnce } from '@/lib/create-once';
import { ApiError } from '@/lib/errors';
import { removePushToken } from '@/lib/notifications';
import { changeHousehold, forgetAccount, signOut } from '@/lib/session';

export type Language = 'pl' | 'en';

export type MeDTO = {
  id: number;
  name: string;
  /** Missing until the person adds one. Then this phone's token is the only way to the account. */
  email: string | null;
  language: Language;
  /** "19:00" */
  reminder_time: string;
  has_password: boolean;
};

export type HouseholdDTO = {
  id: number;
  join_code: string;
  /** Missing in some households from V1. The server then counts days as in Warsaw. */
  timezone: string | null;
  /** Aisle ids in the order of the shop; empty until somebody sets it. */
  aisle_order: string[];
  members: { id: number; name: string; email: string | null }[];
};

type SessionDTO = { session_token: string };

export const meQuery = queryOptions({
  queryKey: keys.me,
  queryFn: () => api.get<MeDTO>('/me'),
  staleTime: Infinity,
});

export const familyQuery = queryOptions({
  queryKey: keys.family,
  queryFn: async ({ client }) => {
    const previous = client.getQueryData<HouseholdDTO>(keys.family);
    const household = await api.get<HouseholdDTO>('/family');
    // The same person moved to another household on another phone.
    if (previous && previous.id !== household.id) await changeHousehold(client, household);
    return household;
  },
  staleTime: Infinity,
});

export const useMe = () => useQuery({ ...meQuery, enabled: !!useSession().token });
export const useFamily = () => useQuery({ ...familyQuery, enabled: !!useSession().token });

export const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const useSignIn = <Variables>(send: (variables: Variables) => Promise<SessionDTO>) => {
  const { setSessionToken } = useSession();
  return useMutation({ mutationFn: send, onSuccess: ({ session_token }) => setSessionToken(session_token) });
};

/** A new person, in a new household or in the one with the given code. */
export const useStart = () => {
  const { language } = useTranslation().i18n;
  return useSignIn((person: { name: string; join_code?: string }) =>
    // Without it, another try after a lost answer would leave an empty household behind.
    createOnce<SessionDTO>('/guest', { ...person, language, timezone: deviceTimezone() })
  );
};

export const useLogIn = () =>
  useSignIn((credentials: { email: string; password: string }) => api.post<SessionDTO>('/login', credentials));

/** Sends a code. The answer is the same for an unknown address. */
export const useRequestEmailCode = () =>
  useMutation({
    mutationFn: (email: string) =>
      api.post('/email_codes', { email }).catch((error: Error) => {
        // This limit lasts much longer than the other ones, so it has its own words.
        const isLimit = error instanceof ApiError && error.status === 429;
        throw isLimit ? new ApiError(429, { email: ['too_many_requests'] }) : error;
      }),
  });

type EmailCode = { email: string; code: string };

export const useLogInWithCode = () =>
  useSignIn((answer: EmailCode) => api.post<SessionDTO>('/email_codes/verify', answer));

/** For a signed-in person. The session stays the same. */
export const useAddEmail = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (answer: EmailCode) => api.post('/email_codes/verify', answer),
    onSuccess: () => refresh(client, 'family'),
  });
};

export const useUpdateMe = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (details: Partial<Pick<MeDTO, 'name' | 'language' | 'reminder_time'>>) =>
      api.patch<MeDTO>('/me', details),
    onSuccess: (me, { language }) => {
      client.setQueryData(keys.me, me);
      // The server names products in the person's language, also inside of recipes, the list and "W domu".
      void refresh(client, 'family', ...(language ? (['products'] as const) : []));
    },
  });
};

/** Signs out the person's other phones. */
export const useChangePassword = () =>
  useMutation({
    mutationFn: (passwords: { current_password: string; new_password: string }) =>
      api.post('/change_password', passwords),
  });

/** Of the two things that the server is told while logging out. */
const GOODBYE = 2500;

/** Waits for the server, but not long, and does not mind a failure. The request itself goes on. */
const politely = (request: Promise<unknown>) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, GOODBYE);
    void request
      .catch(() => {})
      .then(() => {
        clearTimeout(timer);
        resolve();
      });
  });

export const useLogOut = () =>
  useMutation({
    mutationFn: async () => {
      await politely(removePushToken());
      // Without a connection the token stays valid on the server, but this phone forgets it.
      await politely(api.post('/logout'));
      await signOut();
    },
  });

/** Also deletes the household when this is its last person. */
export const useDeleteAccount = () => useMutation({ mutationFn: () => api.delete('/me'), onSuccess: forgetAccount });

export const useUpdateFamily = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (settings: { timezone?: string; aisle_order?: string[] }) =>
      api.patch<HouseholdDTO>('/family', settings),
    onSuccess: (household) => {
      client.setQueryData(keys.family, household);
      // The time zone decides which day is today.
      void refresh(client, 'family', 'meals');
    },
  });
};

export const useNewJoinCode = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<HouseholdDTO>('/family/new_code'),
    onSuccess: (household) => client.setQueryData(keys.family, household),
  });
};

const useMove = <Variables>(send: (variables: Variables) => Promise<HouseholdDTO>) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (variables: Variables) => {
      assertNothingWaiting(client);
      return send(variables);
    },
    onSuccess: (household) => changeHousehold(client, household),
  });
};

export const useJoinFamily = () =>
  useMove((join_code: string) => api.post<HouseholdDTO>('/family/join', { join_code }));

export const useLeaveFamily = () => useMove<void>(() => api.post<HouseholdDTO>('/family/leave'));

/** The first phone gives its time zone to a household that has none. */
export const useEnsureTimezone = () => {
  const { data: household } = useFamily();
  const { mutate, isIdle } = useUpdateFamily();
  const isMissing = !!household && !household.timezone;
  useEffect(() => {
    if (isMissing && isIdle) mutate({ timezone: deviceTimezone() });
  }, [isMissing, isIdle, mutate]);
};
