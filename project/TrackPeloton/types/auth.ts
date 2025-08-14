export type AuthPayload = { //keeps only necessary data
  idToken?: string | null;
  accessToken?: string | null;
  expiresAt?: number | null; // epoch ms
  user?: {
    id?: string | null;
    email?: string | null;
    name?: string | null;
    photo?: string | null;
  };
};
