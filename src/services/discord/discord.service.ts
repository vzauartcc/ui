import { zauApi } from '@/utils/api';
import type { OAuthState } from '../oauth/oauth.types';
import type {
  IBotConfig,
  IBotConfigUpdate,
  IDiscordChannel,
  IDiscordMessage,
  IDiscordRole,
  IServerList,
} from './discord.types';

export const discordService = {
  getState(): Promise<OAuthState> {
    return zauApi.get('discord/state').json();
  },
  linkDiscord(code: string, state: string) {
    return zauApi.post('discord/info', { json: { code, state } }).json();
  },
  getServers(): Promise<Array<IServerList>> {
    return zauApi.get('discord/bot/all-guilds').json();
  },
  getConfig(id: string): Promise<IBotConfig> {
    return zauApi.get(`discord/bot/config/${id}`).json();
  },
  getServerChannels(id: string): Promise<Array<IDiscordChannel>> {
    return zauApi.get(`discord/bot/all-channels?guildId=${id}`, {}).json();
  },
  getServerRoles(id: string): Promise<Array<IDiscordRole>> {
    return zauApi.get(`discord/bot/all-roles?guildId=${id}`, {}).json();
  },
  getChannelMessages(id: string): Promise<Array<IDiscordMessage>> {
    return zauApi.get(`discord/bot/all-messages?channelId=${id}`, {}).json();
  },
  getMessageContent(
    channelId: string,
    messageId: string,
  ): Promise<IDiscordMessage> {
    return zauApi
      .get(
        `discord/bot/message-content?channelId=${channelId}&messageId=${messageId}`,
        {},
      )
      .json();
  },
  saveConfig(config: IBotConfig) {
    const {
      id,
      repostChannels,
      managedRoles,
      ironMic,
      onlineControllers,
      cleanupChannels,
      reminderChannels,
    } = config;
    const body: IBotConfigUpdate = {
      repostChannels,
      managedRoles,
      ironMic,
      onlineControllers,
      cleanupChannels,
      reminderChannels,
    };

    return zauApi
      .put(`discord/bot/config/${id}`, {
        json: body,
      })
      .json();
  },
};
