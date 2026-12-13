import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import type { ResourceType } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const BulkGenerateModal: React.FC<Props> = ({
  isOpen,
  onClose
}) => {
  const { bulkGenerate, showToast } = useAdmin();
  const [resourceType, setResourceType] = useState<ResourceType>('TRAFFIC');
  const [bgMode, setBgMode] = useState<'simple' | 'realistic'>('simple');
  const [intervalSec, setIntervalSec] = useState<string>('60');
  const [profile, setProfile] = useState<'STANDARD' | 'TRIP'>('STANDARD');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedInterval = parseInt(intervalSec, 10);
    if (bgMode === 'simple' && (!parsedInterval || parsedInterval < 1)) {
      showToast('Введите интервал в секундах (минимум 1)', 'error');
      return;
    }
    if (bgMode === 'realistic' && resourceType === 'MINUTES' && profile === 'TRIP') {
      showToast('Профиль Trip доступен только для трафика', 'error');
      return;
    }

    await bulkGenerate({
      resourceType,
      bgMode,
      intervalSec: bgMode === 'simple' ? parsedInterval : undefined,
      profile: bgMode === 'realistic' ? profile : undefined
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">📦 Массовая генерация</h3>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Тип ресурса</label>
            <select
              className="input-control"
              value={resourceType}
              onChange={e => {
                const next = e.target.value as ResourceType;
                setResourceType(next);
                if (next === 'MINUTES') {
                  setProfile('STANDARD');
                }
              }}
            >
              <option value="TRAFFIC">Трафик (ГБ)</option>
              <option value="MINUTES">Минуты</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Режим</label>
            <select
              className="input-control"
              value={bgMode}
              onChange={e => setBgMode(e.target.value as 'simple' | 'realistic')}
            >
              <option value="simple">Простой (по интервалу)</option>
              <option value="realistic">Реалистичный (профиль)</option>
            </select>
          </div>

          {bgMode === 'simple' ? (
            <div className="form-group">
              <label className="form-label">Интервал (секунды)</label>
              <input
                type="number"
                min="1"
                className="input-control"
                value={intervalSec}
                onChange={e => setIntervalSec(e.target.value)}
                placeholder="60"
              />
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">Профиль</label>
              <select
                className="input-control"
                value={profile}
                onChange={e => setProfile(e.target.value as 'STANDARD' | 'TRIP')}
              >
                <option value="STANDARD">Standard — обычное использование</option>
                <option value="TRIP" disabled={resourceType === 'MINUTES'}>Trip — симуляция поездки (только трафик)</option>
              </select>
            </div>
          )}

          <div className="form-group" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Генерация запустится для всех активных пользователей. Пользователи с уже активной
            генерацией или аномалией будут пропущены.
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
              className="btn btn-primary"
              style={{ flex: 1 }}
            >
              Запустить
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
