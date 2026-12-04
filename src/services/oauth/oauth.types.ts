export interface OAuthState {
  state: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
}
