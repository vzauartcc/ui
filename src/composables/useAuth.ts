import { discordService } from '@/services/discord/discord.service';
import { userService } from '@/services/user/user.service';
import { discordRedirectUrl, vatsimAuthRedirectUrl } from '@/utils/uriHelper';
import { toastError } from '@/utils/toast';

async function redirectTo(start: () => Promise<string>): Promise<boolean> {
  try {
    window.location.href = await start();
    return true;
  } catch (e) {
    console.error('failed to start oauth flow', e);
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
  const loginWithVatsim = (currentPath: string) => {
    return startVatsimLogin(currentPath);
  };

  const loginWithDiscord = () => {
    return startDiscordLogin();
  };

  return { loginWithVatsim, loginWithDiscord };
}
