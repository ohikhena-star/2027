import { dataClient } from '@/services/dataClient';
import {
  notificationDispatcher,
  type NotificationChannelAdapter,
  type NotificationPayload,
} from './dispatcher';
import type { NotificationType } from '@/types/domain';

export const inAppNotificationChannel: NotificationChannelAdapter = {
  channel: 'in_app',
  async dispatch(payload: NotificationPayload) {
    await dataClient.createNotification(payload.userId, {
      type: payload.type as NotificationType,
      title: payload.title,
      body: payload.body,
      scheduledFor: payload.scheduledFor,
      entityType: payload.entityType ?? null,
      entityId: payload.entityId ?? null,
    });
  },
};

notificationDispatcher.register(inAppNotificationChannel);
