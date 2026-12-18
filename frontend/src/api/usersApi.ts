import { apiRequest } from './client';
import { formatDateNumeric } from '../utils/datetime';
import { User, FamilyGroup } from '../types';

interface UserRaw {
  user_id: number;
  phone_number: string;
  name?: string;
  group_id?: number;
  group_name?: string;
  role?: string;
  status?: string;
}

interface GroupRaw {
  group_id: number;
  owner_id: number;
  owner_name?: string;
  status: string;
  created_at: string;
  members_count: number;
  name?: string;
}

interface UserLimitDetailRaw {
  resource_type: 'TRAFFIC' | 'MINUTES';
  limit_value: number;
  used_value: number;
  status: 'NOT_SET' | 'ACTIVE' | 'BLOCKED';
}

interface MemberLimitsRaw {
  user_id: number;
  phone_number: string;
  name?: string;
  role: string;
  limits: UserLimitDetailRaw[];
}

interface GroupLimitsRaw {
  group_id: number;
  members: MemberLimitsRaw[];
}

export interface UserLimit {
  resourceType: 'TRAFFIC' | 'MINUTES';
  limitValue: number;
  usedValue: number;
  status: 'NOT_SET' | 'ACTIVE' | 'BLOCKED';
}

function mapUser(raw: UserRaw): User {
  return {
    id: raw.user_id,
    phone: raw.phone_number || '',
    name: raw.name?.trim() || raw.phone_number || `Пользователь #${raw.user_id}`,
    groupId: raw.group_id ?? 0,
    groupName: raw.group_name || '',
    role: (raw.role?.toLowerCase() as 'owner' | 'member') || 'member',
    status: (raw.status?.toLowerCase() as 'active' | 'inactive') || 'active'
  };
}

function pluralizeSurname(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const surname = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  const stem = /[ая]$/i.test(surname) ? surname.slice(0, -1) : surname;
  return /(ов|ев|ёв|ин|ын|ск)$/i.test(stem) ? `${stem}ых` : surname;
}

function mapGroup(raw: GroupRaw, owner?: User): FamilyGroup {
  const statusMap: Record<string, 'Активна' | 'Неактивна'> = {
    ACTIVE: 'Активна',
    DISBANDED: 'Неактивна'
  };
  return {
    id: raw.group_id,
    name: raw.name?.trim() || (owner ? `Семья ${pluralizeSurname(owner.name)}` : `Группа #${raw.group_id}`),
    ownerId: raw.owner_id,
    ownerName: raw.owner_name?.trim() || owner?.name || '',
    status: statusMap[raw.status] || 'Активна',
    membersCount: raw.members_count,
    maxMembers: 4,
    created: raw.created_at ? formatDateNumeric(new Date(raw.created_at)) : ''
  };
}

export const usersApi = {
  async getUsers(): Promise<User[]> {
    try {
      const raw = await apiRequest<UserRaw[]>('/users', {}, true);
      return (raw || []).map(mapUser);
    } catch (e) {
      console.warn('[API] Failed to fetch users, returning empty list:', e);
      return [];
    }
  },

  async getFamilyGroups(users: User[] = []): Promise<FamilyGroup[]> {
    try {
      const raw = await apiRequest<GroupRaw[]>('/groups', {}, true);
      const usersById = new Map(users.map(u => [u.id, u]));
      return (raw || []).map(g => mapGroup(g, usersById.get(g.owner_id)));
    } catch (e) {
      console.warn('[API] Failed to fetch groups, returning empty list:', e);
      return [];
    }
  },

  async getUserLimits(groupId: number, userId: number): Promise<UserLimit[]> {
    if (!groupId) {
      return [];
    }
    const raw = await apiRequest<GroupLimitsRaw>(`/groups/${groupId}/limits`, {}, true);
    const member = (raw?.members || []).find(m => m.user_id === userId);
    if (!member) {
      return [];
    }
    return (member.limits || []).map(limit => ({
      resourceType: limit.resource_type,
      limitValue: limit.limit_value,
      usedValue: limit.used_value,
      status: limit.status
    }));
  }
};
