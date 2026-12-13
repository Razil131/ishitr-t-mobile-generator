import React, { useState, useEffect } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { usersApi } from '../../api';
import type { UserLimit } from '../../api/usersApi';

type ResourceType = 'TRAFFIC' | 'MINUTES';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  selectedUserId: number | null;
  targetLabel: string;
}

export const AnomalyModal: React.FC<Props> = ({
  isOpen,
  onClose,
  selectedUserId,
  targetLabel
}) => {
  const { users, startAnomaly, showToast } = useAdmin();
  const [resourceType, setResourceType] = useState<ResourceType>('TRAFFIC');
  const [limitValue, setLimitValue] = useState<string>('');
  const [userLimits, setUserLimits] = useState<UserLimit[]>([]);
  const [loadingLimits, setLoadingLimits] = useState(false);

  const selectedUser = users.find(u => u.id === selectedUserId);

  useEffect(() => {
    if (!isOpen || !selectedUserId || !selectedUser?.groupId) {
      setUserLimits([]);
      return;
    }
    let cancelled = false;
    setLoadingLimits(true);
    usersApi.getUserLimits(selectedUser.groupId, selectedUserId)
      .then(limits => {
        if (!cancelled) {
          setUserLimits(limits);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUserLimits([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingLimits(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedUserId, selectedUser?.groupId]);

  useEffect(() => {
    const limit = userLimits.find(l => l.resourceType === resourceType);
    if (limit) {
      setLimitValue(String(limit.limitValue));
    }
  }, [resourceType, userLimits]);

  if (!isOpen) return null;

  const unit = resourceType === 'TRAFFIC' ? 'ГБ' : 'мин';
  const hasSnapshot = userLimits.some(l => l.resourceType === resourceType);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      showToast('Пожалуйста, выберите пользователя в блоке "Выбор цели"', 'error');
      return;
    }
    const parsedLimit = parseFloat(limitValue);
    if (!parsedLimit || parsedLimit <= 0) {
      showToast('Введите корректное значение лимита пользователя', 'error');
      return;
    }

    await startAnomaly(
      {
        userId: selectedUserId,
        resourceType,
        limitValue: parsedLimit
      },
      targetLabel
    );
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">🔥 Запуск аномалии</h3>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Тип ресурса</label>
            <select
              className="input-control"
              value={resourceType}
              onChange={e => setResourceType(e.target.value as ResourceType)}
            >
              <option value="TRAFFIC">Трафик (ГБ)</option>
              <option value="MINUTES">Минуты</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Личный лимит пользователя ({unit})</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input-control"
              value={limitValue}
              onChange={e => setLimitValue(e.target.value)}
              placeholder={loadingLimits ? 'Загрузка...' : 'Например, 10'}
              autoFocus
            />
            <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              {hasSnapshot
                ? 'Лимит загружен из Backend Core для группы пользователя.'
                : 'Лимит не найден в Backend Core — укажите значение вручную.'}
            </div>
          </div>

          <div className="form-group" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Генератор спишет случайные 15–50% от лимита равномерно за 6 виртуальных часов
            (180 событий с шагом 120 виртуальных секунд).
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={onClose}
            >
              Отмена
            </button>
            <button
              type="submit"
              className="btn btn-danger-pill"
              style={{ flex: 1, padding: '12px', fontSize: '14px', borderRadius: '8px' }}
            >
              Запустить
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
