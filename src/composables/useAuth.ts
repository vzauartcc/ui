import { discordService } from '@/services/discord/discord.service';
import { userService } from '@/services/user/user.service';
import { discordRedirectUrl, vatsimAuthRedirectUrl } from '@/utils/uriHelper';
import { toastError } from '@/utils/toast';

async function redirectTo(start: () => Promise<string>): Promise<boolean> {
  try {
    window.location.href = await start();
    return true;
  } catch (error) {
    console.error('failed to start oauth flow', error);
    toastError('Error Starting Login!', 'Please try again later.');
    return false;
  }
}

export async function startVatsimLogin(currentPath?: string): Promise<boolean> {
  if (currentPath) {
    localStorage.setItem('redirect', currentPath);
  }

  return redirectTo(async () => {
    const { state, codeChallenge, clientId } =
      await userService.getLoginState();

    return vatsimAuthRedirectUrl({ state, codeChallenge, clientId });
  });
}

export async function startDiscordLogin(): Promise<boolean> {
  return redirectTo(async () => {
    const { state, codeChallenge } = await discordService.getState();

    return discordRedirectUrl({ state, codeChallenge });
  });
}

export function useAuth() {
  return {
    loginWithVatsim: startVatsimLogin,
    loginWithDiscord: startDiscordLogin,
  };
}
