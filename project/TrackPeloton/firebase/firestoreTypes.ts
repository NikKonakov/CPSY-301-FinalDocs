export type DeleteTeamOptions = {
  /** Collection name where team documents are stored (default: "teams") */
  teamCollectionName?: string;
  /** Collection name where user (member) documents are stored (default: "authUsers" or "users", depending on your project setup) */
  userCollectionName?: string;
  /** Name of the user field that stores the team ID (default: "teamId") */
  userTeamIdField?: string;
  /** Set to false to disable automatic updatedAt injection (default: true) */
  autoTimestampUpdatedAt?: boolean;
};
