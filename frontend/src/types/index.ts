export type NavigationTab = 'dashboard' | 'time' | 'events' | 'tariffs';

export interface User {
  id: number;
  phone: string;
  name: string;
  groupId: number;
  groupName: string;
  role: 'owner' | 'member';
  status: 'active' | 'inactive';
}

export interface FamilyGroup {
  id: number;
  name: string;
  ownerId: number;
  ownerName: string;
  status: 'Активна' | 'Неактивна' | 'active';
  membersCount: number;
  maxMembers: number;
  created: string;
}

export interface Tariff {
  id: number;
  name: string;
  traffic: number; // in GB
  minutes: number;
}

export interface SystemInfo {
  realTime: Date;
  virtualTime: Date;
  multiplier: number;
  isPaused: boolean;
  isAccelerated: boolean;
  activeThreads: number;
  lastEvent: string | null;
}

export type ResourceType = 'TRAFFIC' | 'MINUTES';
export type TaskType = 'BACKGROUND' | 'ANOMALY';

export interface ActiveGeneration {
  key: string;
  id: number;
  target: string;
  targetType: 'user' | 'group';
  resourceType: ResourceType;
  taskType: TaskType;
  type: string;
  mode: string;
  modeLabel: string;
  status: string;
  startedAt: string;
}

export interface InstantDeductPayload {
  userId: number;
  amount: number;
  resourceType: ResourceType;
}

export interface DuplicateEventsPayload {
  userId: number;
  amount: number;
  resourceType: ResourceType;
  repeatCount: number;
}

export interface AnomalyPayload {
  userId: number;
  resourceType: ResourceType;
  limitValue: number;
}

export interface DelayedEventPayload {
  userId: number;
  amount: number;
  resourceType: ResourceType;
  hoursAgo: number;
}

export interface BulkGeneratePayload {
  resourceType: ResourceType;
  bgMode: 'simple' | 'realistic';
  intervalSec?: number;
  profile?: 'STANDARD' | 'TRIP';
}

export interface BackgroundGenPayload {
  targetMode: 'user' | 'group';
  targetId: number;
  resourceType: ResourceType;
  bgMode: 'simple' | 'realistic';
  intervalSec?: number;
  profile?: 'STANDARD' | 'TRIP';
}

export interface StopGenerationPayload {
  key: string;
  userId: number;
  resourceType: ResourceType;
  taskType: TaskType;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}
