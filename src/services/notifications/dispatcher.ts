export type NotificationChannelType = 'in_app' | 'email' | 'web_push';

export interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  body: string;
  scheduledFor: string;
  entityType?: string;
  entityId?: string;
}

export interface NotificationChannelAdapter {
  channel: NotificationChannelType;
  dispatch(payload: NotificationPayload): Promise<void>;
}

/**
 * Extensible notification dispatcher.
 * Phase 8 adds concrete InAppChannel delivery; email and Web Push adapters plug in cleanly here.
 */
export class NotificationDispatcher {
  private channels = new Map<NotificationChannelType, NotificationChannelAdapter>();

  register(adapter: NotificationChannelAdapter): void {
    this.channels.set(adapter.channel, adapter);
  }

  async send(channel: NotificationChannelType, payload: NotificationPayload): Promise<void> {
    const adapter = this.channels.get(channel);
    if (!adapter) return;
    await adapter.dispatch(payload);
  }
}

export const notificationDispatcher = new NotificationDispatcher();
