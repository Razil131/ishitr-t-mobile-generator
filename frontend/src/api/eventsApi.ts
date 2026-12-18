import { apiRequest } from './client';
import { formatTimeOnly } from '../utils/datetime';
import {
  InstantDeductPayload,
  DuplicateEventsPayload,
  AnomalyPayload,
  DelayedEventPayload,
  BulkGeneratePayload,
  BackgroundGenPayload,
  ActiveGeneration,
  StopGenerationPayload,
  ResourceType,
  TaskType,
  User
} from '../types';

interface TaskInfoRaw {
  user_id: number;
  resource_type: string;
  mode: string | null;
  profile_type: string | null;
  interval_seconds: number;
  task_type?: string;
  started_at?: string;
}

interface GenerationStatusRaw {
  active_tasks: TaskInfoRaw[];
}

interface MassGenerationStartRaw {
  total_active_users: number;
  started_count: number;
  ignored_count: number;
  message: string;
}

export function resourceLabel(resourceType: ResourceType): string {
  return resourceType === 'TRAFFIC' ? 'Трафик' : 'Минуты';
}

export function resourceUnit(resourceType: ResourceType): string {
  return resourceType === 'TRAFFIC' ? 'ГБ' : 'мин';
}

function generationKey(userId: number, resourceType: ResourceType, taskType: TaskType): string {
  return `${userId}-${resourceType}-${taskType}`;
}

function buildModeLabel(resourceType: ResourceType, taskType: TaskType, raw: TaskInfoRaw): string {
  if (taskType === 'ANOMALY') {
    return `${resourceLabel(resourceType)} · Аномалия`;
  }
  if (raw.mode === 'SIMPLE') {
    return `${resourceLabel(resourceType)} · Простой (${raw.interval_seconds}с)`;
  }
  return `${resourceLabel(resourceType)} · ${raw.profile_type === 'TRIP' ? 'Поездка' : 'Стандарт'}`;
}

function mapTaskToGeneration(raw: TaskInfoRaw, user?: User): ActiveGeneration {
  const resourceType = raw.resource_type as ResourceType;
  const taskType = (raw.task_type as TaskType) || 'BACKGROUND';
  const isAnomaly = taskType === 'ANOMALY';

  return {
    key: generationKey(raw.user_id, resourceType, taskType),
    id: raw.user_id,
    target: user ? `${user.name} (${user.phone})` : `User #${raw.user_id}`,
    targetType: 'user',
    resourceType,
    taskType,
    type: isAnomaly ? 'Аномалия' : 'Фоновая',
    mode: isAnomaly ? `${resourceType} ANOMALY` : `${resourceType} ${raw.mode}`,
    modeLabel: buildModeLabel(resourceType, taskType, raw),
    status: 'Активна',
    startedAt: formatStartedAt(raw.started_at)
  };
}

function formatStartedAt(value?: string): string {
  if (!value) {
    return '';
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : formatTimeOnly(parsed);
}

function backgroundBody(
  userId: number,
  payload: BackgroundGenPayload
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    user_id: userId,
    resource_type: payload.resourceType,
    mode: payload.bgMode === 'simple' ? 'SIMPLE' : 'REALISTIC'
  };
  if (payload.bgMode === 'simple') {
    body.interval_seconds = payload.intervalSec || 5;
  } else {
    body.profile_type = payload.profile || 'STANDARD';
  }
  return body;
}

export const eventsApi = {
  async instantDeduct(payload: InstantDeductPayload): Promise<{ success: boolean; eventId: string }> {
    const res = await apiRequest<{ event_id: string }>('/events/instant-deduct', {
      method: 'POST',
      body: JSON.stringify({
        user_id: payload.userId,
        resource_type: payload.resourceType,
        amount: payload.amount
      })
    });
    return { success: true, eventId: res.event_id };
  },

  async sendDuplicateEvents(payload: DuplicateEventsPayload): Promise<{
    eventId: string;
    repeatCount: number;
  }> {
    const res = await apiRequest<{ event_id: string; repeat_count: number }>('/events/duplicate', {
      method: 'POST',
      body: JSON.stringify({
        user_id: payload.userId,
        resource_type: payload.resourceType,
        amount: payload.amount,
        repeat_count: payload.repeatCount
      })
    });
    return { eventId: res.event_id, repeatCount: res.repeat_count };
  },

  async startAnomaly(payload: AnomalyPayload, targetLabel: string): Promise<ActiveGeneration> {
    await apiRequest<Record<string, unknown>>('/events/anomaly/user/start', {
      method: 'POST',
      body: JSON.stringify({
        user_id: payload.userId,
        resource_type: payload.resourceType,
        user_limits: [
          { resource_type: payload.resourceType, limit_value: payload.limitValue }
        ]
      })
    });
    return {
      key: generationKey(payload.userId, payload.resourceType, 'ANOMALY'),
      id: payload.userId,
      target: targetLabel,
      targetType: 'user',
      resourceType: payload.resourceType,
      taskType: 'ANOMALY',
      type: 'Аномалия',
      mode: `${payload.resourceType} ANOMALY`,
      modeLabel: `${resourceLabel(payload.resourceType)} · Аномалия`,
      status: 'Активна',
      startedAt: formatTimeOnly(new Date())
    };
  },

  async sendDelayedEvent(payload: DelayedEventPayload): Promise<{ success: boolean; eventId: string }> {
    const res = await apiRequest<{ event_id: string }>('/events/delayed', {
      method: 'POST',
      body: JSON.stringify({
        user_id: payload.userId,
        resource_type: payload.resourceType,
        amount: payload.amount,
        hours_ago: payload.hoursAgo
      })
    });
    return { success: true, eventId: res.event_id };
  },

  async bulkGenerate(payload: BulkGeneratePayload): Promise<{
    totalActiveUsers: number;
    startedCount: number;
    ignoredCount: number;
  }> {
    const body: Record<string, unknown> = {
      resource_type: payload.resourceType,
      mode: payload.bgMode === 'simple' ? 'SIMPLE' : 'REALISTIC'
    };
    if (payload.bgMode === 'simple') {
      body.interval_seconds = payload.intervalSec || 60;
    } else {
      body.profile_type = payload.profile || 'STANDARD';
    }
    const res = await apiRequest<MassGenerationStartRaw>('/events/background/all/start', {
      method: 'POST',
      body: JSON.stringify(body)
    });
    return {
      totalActiveUsers: res.total_active_users,
      startedCount: res.started_count,
      ignoredCount: res.ignored_count
    };
  },

  async startBackgroundGeneration(
    payload: BackgroundGenPayload,
    users: User[],
    targetLabel: string
  ): Promise<{ started: number; ignored: number; generations: ActiveGeneration[] }> {
    const targetUserIds = payload.targetMode === 'user'
      ? [payload.targetId]
      : users.filter(u => u.groupId === payload.targetId).map(u => u.id);

    const generations: ActiveGeneration[] = [];
    let ignored = 0;

    for (const userId of targetUserIds) {
      try {
        await apiRequest<Record<string, string>>('/events/background/user/start', {
          method: 'POST',
          body: JSON.stringify(backgroundBody(userId, payload))
        });
        generations.push({
          key: generationKey(userId, payload.resourceType, 'BACKGROUND'),
          id: userId,
          target: targetLabel,
          targetType: payload.targetMode,
          resourceType: payload.resourceType,
          taskType: 'BACKGROUND',
          type: 'Фоновая',
          mode: payload.bgMode === 'simple' ? 'SIMPLE' : 'REALISTIC',
          modeLabel: payload.bgMode === 'simple'
            ? `${resourceLabel(payload.resourceType)} · Простой (${payload.intervalSec || 5}с)`
            : `${resourceLabel(payload.resourceType)} · ${payload.profile === 'TRIP' ? 'Поездка' : 'Стандарт'}`,
          status: 'Активна',
          startedAt: formatTimeOnly(new Date())
        });
      } catch {
        ignored++;
      }
    }

    return { started: generations.length, ignored, generations };
  },

  async stopGeneration(payload: StopGenerationPayload): Promise<void> {
    if (payload.taskType === 'ANOMALY') {
      await apiRequest<void>('/events/anomaly/user/stop', {
        method: 'POST',
        body: JSON.stringify({ user_id: payload.userId })
      });
      return;
    }
    await apiRequest<void>('/events/background/user/stop', {
      method: 'POST',
      body: JSON.stringify({
        user_id: payload.userId,
        resource_type: payload.resourceType
      })
    });
  },

  async getActiveGenerations(users: User[] = []): Promise<ActiveGeneration[]> {
    const usersById = new Map(users.map(u => [u.id, u]));
    const raw = await apiRequest<GenerationStatusRaw>('/events/background/status');
    return (raw.active_tasks || []).map(task => mapTaskToGeneration(task, usersById.get(task.user_id)));
  }
};
