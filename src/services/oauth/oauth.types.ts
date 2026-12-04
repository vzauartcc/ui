export interface OAuthState {
  state: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
}

/** VATSIM login state includes the client id the API will use for the token exchange. */
export interface VatsimOAuthState extends OAuthState {
  clientId: string;
}
