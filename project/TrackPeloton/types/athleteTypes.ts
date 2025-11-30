import type { FirebaseBaseDocument } from './dbTypes';

/**
 * Lightweight athlete data type used for displaying basic information in UI lists.
 * Contains only the minimal fields required for roster or dropdown displays.
 *
 * @template T extends FirebaseBaseDocument
 */
export type AthleteListItem = {
  id: string;
  email: string;
  teamId: string | string[] | null;
  name: string;
  displayName?: string;
} & Partial<FirebaseBaseDocument>;
