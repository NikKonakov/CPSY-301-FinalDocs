import { useSession } from '@/context/authContext';
import {
  DB,
  getDocument,
  getTeamsByCoachOrMemberIds,
} from '@/firebase/firestoreFunctions';
import type { FirebaseAuthUser } from '@/types/authTypes';
import { FirebaseReturnedDocument } from '@/types/dbTypes';
import {
  GoogleSignin,
  User as GoogleUser,
} from '@react-native-google-signin/google-signin';
import * as React from 'react';

export type DisplayUser = {
  id: string;
  name: string;
  email: string;
  role: 'coach' | 'athlete' | 'admin';
  photoUrl?: string | null;
  teamName?: string; // for athlete users
  preferences?: {
    notifications?: boolean;
  };
};

type AuthUsersDoc = {
  id: string;
  email?: string;
  name?: string;
  role?: 'coach' | 'athlete' | 'admin';
  photoUrl?: string;
};

function mergeDisplayUser(
  authDoc: AuthUsersDoc | null,
  sessionUser: FirebaseAuthUser | null,
  googleUser: GoogleUser | null
): DisplayUser | null {
  const id =
    sessionUser?.id ??
    sessionUser?.user?.id ??
    googleUser?.user?.id ??
    authDoc?.id ??
    null;
  if (!id) return null;

  const roleRaw =
    (sessionUser?.role as string) ?? (authDoc?.role as string) ?? 'athlete';
  const role = roleRaw.toLowerCase() as DisplayUser['role'];

  return {
    id,
    name:
      authDoc?.name ??
      sessionUser?.name ??
      sessionUser?.user?.name ??
      googleUser?.user?.name ??
      'User',
    email:
      sessionUser?.email ??
      sessionUser?.user?.email ??
      authDoc?.email ??
      googleUser?.user?.email ??
      '',
    role,
    photoUrl:
      sessionUser?.user?.photo ??
      (sessionUser as { photoURL?: string | null } | null)?.photoURL ??
      authDoc?.photoUrl ??
      googleUser?.user?.photo ??
      null,
  };
}

export function useDisplayUser() {
  const { userData, isReady } = useSession() as {
    userData: FirebaseAuthUser | null;
    isReady?: boolean;
  };

  const sessionUser = userData;
  const [googleUser] = React.useState<GoogleUser | null>(
    GoogleSignin.getCurrentUser()
  );

  const uid =
    sessionUser?.id ??
    (sessionUser as { user?: { id?: string } })?.user?.id ??
    googleUser?.user?.id ??
    null;

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [user, setUser] = React.useState<DisplayUser | null>(null);

  const load = React.useCallback(async () => {
    // if uid is not ready yet, wait
    if (!uid && isReady === false) {
      setLoading(true);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1) if authUsers/{uid} exists, read it (it's OK if not)
      let authDoc = uid
        ? ((await getDocument<AuthUsersDoc>('authUsers', uid)) ?? null)
        : null;

      if (!authDoc) {
        const email =
          sessionUser?.email ??
          sessionUser?.user?.email ??
          googleUser?.user?.email ??
          '';
        if (email) {
          authDoc = await queryFirstByField<AuthUsersDoc>(
            'authUsers',
            'email',
            email
          );
        }
      }

      // 2) Merge: authDoc + session + google (guarantee minimum display)
      const merged = mergeDisplayUser(authDoc, sessionUser, googleUser);
      if (!merged) {
        setUser(null);
        setLoading(false);
        return;
      }

      if (sessionUser?.role)
        merged.role = sessionUser.role as DisplayUser['role'];

      // 3) if athlete, attach team name
      if (merged.role === 'athlete') {
        try {
          const teams = await getTeamsByCoachOrMemberIds([merged.id]);
          const myTeam = (teams ?? []).find(
            (t) =>
              Array.isArray(t?.memberIds) && t.memberIds.includes(merged.id)
          );
          merged.teamName = myTeam?.name ?? undefined;
        } catch (teamErr) {
          // Team retrieval failure is not critical
          console.warn('[useDisplayUser] Failed to load team:', teamErr);
        }
      }

      setUser(merged);
    } catch (e: unknown) {
      const errorMessage =
        e instanceof Error ? e.message : 'Failed to load user';
      console.error('[useDisplayUser] Error loading user:', e);
      setError(errorMessage);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [uid, sessionUser, googleUser, isReady]);

  React.useEffect(() => {
    load();
  }, [load]);

  return { loading, error, user, refresh: load };
}

async function queryFirstByField<T = Record<string, unknown>>(
  collectionPath: string,
  field: string,
  value: unknown
): Promise<(T & FirebaseReturnedDocument) | null> {
  try {
    const snap = await DB.collection(collectionPath)
      .where(field, '==', value)
      .limit(1)
      .get();

    if (snap.empty) return null;
    const doc = snap.docs[0];
    if (!doc) return null;
    return { id: doc.id, ...(doc.data() as T) };
  } catch (error) {
    console.error('[queryFirstByField] Error:', error);
    return null;
  }
}
