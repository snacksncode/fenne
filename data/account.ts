import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/hooks/use-session';
import { keys, refresh, refreshFirst } from '@/data/keys';
import { useIsOnline } from '@/hooks/use-is-online';
import { api } from '@/lib/api';
import { assertNothingWaiting } from '@/lib/changes';
import { createOnce } from '@/lib/create-once';
import { startGuide, stopGuide } from '@/lib/guide';
import { ApiError } from '@/lib/errors';
import { removePushToken } from '@/lib/notifications';
import { changeHousehold, forgetAccount, setSessionToken, signOut } from '@/lib/session';

export type Language = 'pl' | 'en';

export type MeDTO = {
  id: number;
  name: string;
  email: string | null;
  language: Language;
  reminder_time: string;
  has_password: boolean;
};

export type HouseholdDTO = {
  id: number;
  join_code: string;
  timezone: string | null;
  aisle_order: string[];
  learned_aisle_order: string[];
  host_id: number;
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
    if (previous && previous.id !== household.id) await changeHousehold(client, household);
    return household;
  },
  staleTime: Infinity,
});

export const useMe = () => useQuery({ ...meQuery, enabled: !!useSession().token });
export function useSavedEmail() {
  const client = useQueryClient();
  return async () => (await client.fetchQuery({ ...meQuery, staleTime: 0, networkMode: 'always', retry: false })).email;
}
export const useFamily = () => useQuery({ ...familyQuery, enabled: !!useSession().token });

export const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const useSignIn = <Variables>(send: (variables: Variables) => Promise<SessionDTO>, isNew = (_: Variables) => false) => {
  return useMutation({
    mutationFn: send,
    onSuccess: ({ session_token }, variables) => {
      if (isNew(variables)) startGuide();
      else stopGuide();
      return setSessionToken(session_token);
    },
  });
};

export const useStart = () => {
  const { language } = useTranslation().i18n;
  return useSignIn(
    (person: { name: string; join_code?: string }) =>
      createOnce<SessionDTO>('/guest', { ...person, language, timezone: deviceTimezone() }),
    ({ join_code }) => !join_code
  );
};

export const useLogIn = () =>
  useSignIn((credentials: { email: string; password: string }) => api.post<SessionDTO>('/login', credentials));

export const useRequestEmailCode = () =>
  useMutation({
    mutationFn: (email: string) =>
      api.post('/email_codes', { email }).catch((error: Error) => {
        const isLimit = error instanceof ApiError && error.status === 429;
        throw isLimit ? new ApiError(429, { email: ['too_many_requests'] }) : error;
      }),
  });

type EmailCode = { email: string; code: string };

export const useLogInWithCode = () =>
  useSignIn((answer: EmailCode) => api.post<SessionDTO>('/email_codes/verify', answer));

export const useAddEmail = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (answer: EmailCode) => api.post('/email_codes/verify', answer),
    onSuccess: () => refreshFirst(client, 'family'),
  });
};

export const useUpdateMe = () => {
  const client = useQueryClient();
  return useMutation({
    scope: { id: 'me' },
    mutationFn: (details: Partial<Pick<MeDTO, 'name' | 'language' | 'reminder_time'>>) =>
      api.patch<MeDTO>('/me', details),
    onSuccess: (me, { language }) => {
      client.setQueryData(keys.me, me);
      void refresh(client, 'family', ...(language ? (['products'] as const) : []));
    },
  });
};

export const useChangePassword = () =>
  useMutation({
    mutationFn: (passwords: { current_password: string; new_password: string }) =>
      api.post('/change_password', passwords),
  });

const GOODBYE = 2500;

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
      await politely(api.post('/logout'));
      await signOut();
    },
  });

export const useDeleteAccount = () => useMutation({ mutationFn: () => api.delete('/me'), onSuccess: forgetAccount });

export const useUpdateFamily = () => {
  const client = useQueryClient();
  return useMutation({
    scope: { id: 'family' },
    mutationFn: (settings: { timezone?: string; aisle_order?: string[] }) =>
      api.patch<HouseholdDTO>('/family', settings),
    onSuccess: (household) => {
      client.setQueryData(keys.family, household);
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

export const useRemoveMember = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<HouseholdDTO>(`/family/members/${id}`),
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
    onSuccess: (household) => {
      stopGuide();
      return changeHousehold(client, household);
    },
  });
};

export const useJoinFamily = () =>
  useMove((join_code: string) => api.post<HouseholdDTO>('/family/join', { join_code }));

export const useLeaveFamily = () => useMove<void>(() => api.post<HouseholdDTO>('/family/leave'));

export const useEnsureTimezone = () => {
  const { data: household } = useFamily();
  const { mutate, isPending } = useUpdateFamily();
  const isMissing = !!household && !household.timezone;
  const isOnline = useIsOnline();
  const isWanted = isMissing && isOnline;
  const ensure = useEffectEvent(() => {
    if (!isPending) mutate({ timezone: deviceTimezone() });
  });
  useEffect(() => {
    if (isWanted) ensure();
  }, [isWanted]);
};
