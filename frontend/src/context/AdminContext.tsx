import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  NavigationTab,
  User,
  FamilyGroup,
  Tariff,
  SystemInfo,
  ActiveGeneration,
  InstantDeductPayload,
  DuplicateEventsPayload,
  AnomalyPayload,
  DelayedEventPayload,
  BulkGeneratePayload,
  BackgroundGenPayload,
  StopGenerationPayload,
  ToastMessage
} from '../types';
import {
  usersApi,
  tariffsApi,
  timeApi,
  eventsApi,
  resourceUnit
} from '../api';
import { formatTimeOnly } from '../utils/datetime';

interface AdminContextType {
  currentTab: NavigationTab;
  setCurrentTab: (tab: NavigationTab) => void;
  systemInfo: SystemInfo;
  users: User[];
  groups: FamilyGroup[];
  tariffs: Tariff[];
  activeGenerations: ActiveGeneration[];
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  // Time controls
  updateMultiplier: (multiplier: number) => Promise<void>;
  resetTime: () => Promise<void>;
  pauseTime: () => Promise<void>;
  resumeTime: () => Promise<void>;
  togglePause: () => Promise<void>;
  // Tariffs
  createTariff: (tariff: Omit<Tariff, 'id'>) => Promise<boolean>;
  deleteTariff: (id: number) => Promise<void>;
  refreshTariffs: () => Promise<void>;
  // Users & Groups
  refreshUsers: () => Promise<void>;
  refreshGroups: () => Promise<void>;
  // Events
  instantDeduct: (payload: InstantDeductPayload) => Promise<void>;
  sendDuplicateEvents: (payload: DuplicateEventsPayload) => Promise<void>;
  startAnomaly: (payload: AnomalyPayload, targetLabel: string) => Promise<void>;
  sendDelayedEvent: (payload: DelayedEventPayload) => Promise<void>;
  bulkGenerate: (payload: BulkGeneratePayload) => Promise<void>;
  startBackgroundGen: (payload: BackgroundGenPayload, targetLabel: string) => Promise<void>;
  stopGeneration: (payload: StopGenerationPayload) => Promise<void>;
  stopAllGenerations: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType | null>(null);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  
  // Real-time and Virtual-time states
  const [systemInfo, setSystemInfo] = useState<SystemInfo>({
    realTime: new Date(),
    virtualTime: new Date(),
    multiplier: 1,
    isPaused: false,
    isAccelerated: false,
    activeThreads: 0,
    lastEvent: null
  });

  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<FamilyGroup[]>([]);
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [activeGenerations, setActiveGenerations] = useState<ActiveGeneration[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const lastRealTimeRef = useRef<number>(Date.now());
  const usersRef = useRef<User[]>([]);
  const groupsRef = useRef<FamilyGroup[]>([]);
  const activeGenerationsRef = useRef<ActiveGeneration[]>([]);
  const systemInfoRef = useRef(systemInfo);
  systemInfoRef.current = systemInfo;
  usersRef.current = users;
  groupsRef.current = groups;
  activeGenerationsRef.current = activeGenerations;

  // Toast notification helper
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3200);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Initial data loading
  useEffect(() => {
    usersApi.getUsers()
      .then(list => {
        usersRef.current = list;
        setUsers(list);
        usersApi.getFamilyGroups(list).then(setGroups).catch(() => {});
        eventsApi.getActiveGenerations(list).then(setActiveGenerations).catch(() => {});
        return null;
      })
      .catch(() => {});
    tariffsApi.getTariffs().then(setTariffs).catch(() => {});
    // Poll active generations every 3 seconds
    const genInterval = setInterval(() => {
      eventsApi.getActiveGenerations(usersRef.current).then(setActiveGenerations).catch(() => {});
    }, 3000);

    // Load real time status from backend on startup
    timeApi.getTimeStatus().then(status => {
      setSystemInfo(prev => ({
        ...prev,
        realTime: new Date(status.realTime),
        virtualTime: new Date(status.virtualTime),
        multiplier: status.multiplier,
        isPaused: status.isPaused,
        isAccelerated: status.isAccelerated
      }));
    }).catch(e => console.warn('[API] Failed to load initial time status:', e));
    return () => clearInterval(genInterval);
  }, []);

  // Real-time timer ticker
  useEffect(() => {
    lastRealTimeRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const delta = now - lastRealTimeRef.current;
      lastRealTimeRef.current = now;

      setSystemInfo(prev => {
        let nextVirtual: Date;
        if (prev.isPaused) {
          nextVirtual = prev.virtualTime;
        } else if (prev.isAccelerated) {
          nextVirtual = new Date(prev.virtualTime.getTime() + delta * prev.multiplier);
        } else {
          nextVirtual = new Date(now);
        }

        return {
          ...prev,
          realTime: new Date(now),
          virtualTime: nextVirtual,
          activeThreads: activeGenerations.length
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeGenerations.length]);

  // Time control actions
  const updateMultiplier = async (multiplier: number) => {
    try {
      await timeApi.setMultiplier(multiplier);
      setSystemInfo(prev => ({
        ...prev,
        multiplier,
        isAccelerated: true,
        isPaused: false
      }));
      showToast(`Время ускорено в ${multiplier} раз`, 'success');
    } catch {
      showToast('Ошибка при ускорении времени', 'error');
    }
  };

  const resetTime = async () => {
    try {
      await timeApi.reset();
      const now = new Date();
      setSystemInfo(prev => ({
        ...prev,
        realTime: now,
        virtualTime: now,
        multiplier: 1,
        isAccelerated: false,
        isPaused: false
      }));
      showToast('Время сброшено до реального', 'success');
    } catch {
      showToast('Ошибка при сбросе времени', 'error');
    }
  };

  const pauseTime = async () => {
    try {
      await timeApi.pause();
      setSystemInfo(prev => ({ ...prev, isPaused: true }));
      showToast('Генерация приостановлена', 'info');
    } catch {
      showToast('Ошибка при остановке времени', 'error');
    }
  };

  const resumeTime = async () => {
    try {
      await timeApi.resume();
      setSystemInfo(prev => ({ ...prev, isPaused: false }));
      showToast('Генерация возобновлена', 'success');
    } catch {
      showToast('Ошибка при возобновлении времени', 'error');
    }
  };

  const togglePause = async () => {
    if (systemInfo.isPaused) {
      await resumeTime();
    } else {
      await pauseTime();
    }
  };

  // Tariff actions
  const createTariff = async (tariffData: Omit<Tariff, 'id'>): Promise<boolean> => {
    try {
      const created = await tariffsApi.createTariff(tariffData);
      setTariffs(prev => [...prev, created]);
      showToast(`Тариф "${created.name}" успешно создан`, 'success');
      return true;
    } catch {
      showToast('Не удалось создать тариф', 'error');
      return false;
    }
  };

  const deleteTariff = async (id: number) => {
    try {
      await tariffsApi.deleteTariff(id);
      setTariffs(prev => prev.filter(t => t.id !== id));
      showToast('Тариф удалён', 'info');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Ошибка при удалении тарифа';
      showToast(message, 'error');
    }
  };

  const refreshTariffs = async () => {
    const list = await tariffsApi.getTariffs();
    setTariffs(list);
    showToast('Данные тарифов обновлены', 'success');
  };

  const refreshUsers = async () => {
    const list = await usersApi.getUsers();
    usersRef.current = list;
    setUsers(list);
    showToast('Данные пользователей обновлены', 'success');
  };

  const refreshGroups = async () => {
    const list = await usersApi.getFamilyGroups(usersRef.current);
    setGroups(list);
    showToast('Данные групп обновлены', 'success');
  };

  // Event emulation actions
  const instantDeduct = async (payload: InstantDeductPayload) => {
    try {
      await eventsApi.instantDeduct(payload);
      const user = users.find(u => u.id === payload.userId);
      const unit = payload.resourceType === 'TRAFFIC' ? 'ГБ' : 'мин';
      const timeStr = formatTimeOnly(systemInfo.virtualTime);
      setSystemInfo(prev => ({ ...prev, lastEvent: `${timeStr} — Списание ${payload.amount} ${unit}` }));
      showToast(`Событие опубликовано: списание ${payload.amount} ${unit} для ${user?.name || 'пользователя'}`, 'success');
    } catch {
      showToast('Ошибка при отправке события', 'error');
    }
  };

  const startAnomaly = async (payload: AnomalyPayload, targetLabel: string) => {
    try {
      const newGen = await eventsApi.startAnomaly(payload, targetLabel);
      setActiveGenerations(prev => [...prev.filter(g => g.key !== newGen.key), newGen]);
      const timeStr = formatTimeOnly(systemInfo.virtualTime);
      const unit = resourceUnit(payload.resourceType);
      setSystemInfo(prev => ({ ...prev, lastEvent: `${timeStr} — Аномалия ${payload.resourceType === 'TRAFFIC' ? 'трафика' : 'минут'} (15–50% от лимита ${payload.limitValue} ${unit})` }));
      showToast(`Аномалия запущена: 15–50% от лимита ${payload.limitValue} ${unit} за 6 виртуальных часов`, 'success');
    } catch {
      showToast('Ошибка при запуске аномалии', 'error');
    }
  };

  const sendDuplicateEvents = async (payload: DuplicateEventsPayload) => {
    try {
      const result = await eventsApi.sendDuplicateEvents(payload);
      const user = users.find(u => u.id === payload.userId);
      const unit = resourceUnit(payload.resourceType);
      const timeStr = formatTimeOnly(systemInfo.virtualTime);
      setSystemInfo(prev => ({
        ...prev,
        lastEvent: `${timeStr} — ${result.repeatCount} копий события (event_id ${result.eventId.slice(0, 8)}…)`
      }));
      showToast(
        `Отправлено ${result.repeatCount} копий события для ${user?.name || 'пользователя'}: ` +
          `ожидается одно списание ${payload.amount} ${unit} (BR-04)`,
        'success'
      );
    } catch {
      showToast('Ошибка при отправке копий события', 'error');
    }
  };

  const sendDelayedEvent = async (payload: DelayedEventPayload) => {
    try {
      await eventsApi.sendDelayedEvent(payload);
      const eventTime = new Date(systemInfo.virtualTime.getTime() - payload.hoursAgo * 3600000);
      const timeStr = formatTimeOnly(eventTime);
      const unit = resourceUnit(payload.resourceType);
      setSystemInfo(prev => ({ ...prev, lastEvent: `${timeStr} (запоздалое) — ${payload.amount} ${unit}` }));
      showToast(`Запоздалое событие опубликовано (время: ${timeStr})`, 'success');
    } catch {
      showToast('Ошибка при отправке запоздалого события', 'error');
    }
  };

  const bulkGenerate = async (payload: BulkGeneratePayload) => {
    try {
      const res = await eventsApi.bulkGenerate(payload);
      const timeStr = formatTimeOnly(systemInfo.virtualTime);
      const unit = resourceUnit(payload.resourceType);
      setSystemInfo(prev => ({ ...prev, lastEvent: `${timeStr} — Массовая генерация (${res.startedCount} польз., ${unit})` }));
      showToast(
        `Массовая генерация: запущено для ${res.startedCount} из ${res.totalActiveUsers} пользователей` +
          (res.ignoredCount > 0 ? `, уже активны: ${res.ignoredCount}` : ''),
        'success'
      );
    } catch {
      showToast('Ошибка при массовой генерации', 'error');
    }
  };

  const startBackgroundGen = async (payload: BackgroundGenPayload, targetLabel: string) => {
    try {
      const result = await eventsApi.startBackgroundGeneration(
        payload,
        usersRef.current,
        targetLabel
      );
      if (result.started === 0) {
        showToast('Не удалось запустить генерацию: цели уже активны или не найдены', 'error');
        return;
      }
      setActiveGenerations(prev => {
        const keys = new Set(result.generations.map(g => g.key));
        return [...prev.filter(g => !keys.has(g.key)), ...result.generations];
      });
      showToast(
        `Фоновая генерация запущена: ${result.started}` +
          (result.ignored > 0 ? `, проигнорировано: ${result.ignored}` : ''),
        'success'
      );
    } catch {
      showToast('Ошибка при запуске фоновой генерации', 'error');
    }
  };

  const stopGeneration = async (payload: StopGenerationPayload) => {
    try {
      const targetGen = activeGenerationsRef.current.find(g => g.key === payload.key);
      await eventsApi.stopGeneration(payload);
      setActiveGenerations(prev => prev.filter(g => g.key !== payload.key));
      showToast(`Генерация остановлена: ${targetGen?.target || payload.userId}`, 'success');
    } catch {
      showToast('Ошибка при остановке генерации', 'error');
      eventsApi.getActiveGenerations(usersRef.current).then(setActiveGenerations).catch(() => {});
    }
  };

  const stopAllGenerations = async () => {
    const tasks = [...activeGenerationsRef.current];
    if (tasks.length === 0) {
      showToast('Нет активных генераций', 'info');
      return;
    }

    let stopped = 0;
    let failed = 0;
    for (const task of tasks) {
      try {
        await eventsApi.stopGeneration({
          key: task.key,
          userId: task.id,
          resourceType: task.resourceType,
          taskType: task.taskType
        });
        stopped++;
      } catch {
        failed++;
      }
    }

    eventsApi.getActiveGenerations(usersRef.current).then(setActiveGenerations).catch(() => {});
    showToast(
      `Остановлено: ${stopped}` + (failed > 0 ? `, ошибок: ${failed}` : ''),
      failed > 0 ? 'error' : 'success'
    );
  };

  return (
    <AdminContext.Provider
      value={{
        currentTab,
        setCurrentTab,
        systemInfo,
        users,
        groups,
        tariffs,
        activeGenerations,
        toasts,
        showToast,
        removeToast,
        updateMultiplier,
        resetTime,
        pauseTime,
        resumeTime,
        togglePause,
        createTariff,
        deleteTariff,
        refreshTariffs,
        refreshUsers,
        refreshGroups,
        instantDeduct,
        sendDuplicateEvents,
        startAnomaly,
        sendDelayedEvent,
        bulkGenerate,
        startBackgroundGen,
        stopGeneration,
        stopAllGenerations
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
