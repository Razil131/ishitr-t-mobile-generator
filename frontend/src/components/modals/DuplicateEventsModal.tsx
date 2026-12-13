import React, { useState } from 'react';
import { useAdmin } from '../../context/AdminContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  selectedUserId: number | null;
}

export const DuplicateEventsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  selectedUserId
}) => {
  const { sendDuplicateEvents, showToast } = useAdmin();
  const [amount, setAmount] = useState<string>('0.5');
  const [resourceType, setResourceType] = useState<'TRAFFIC' | 'MINUTES'>('TRAFFIC');
  const [repeatCount, setRepeatCount] = useState<number>(5);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      showToast('Пожалуйста, выберите пользователя в блоке "Выбор цели"', 'error');
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      showToast('Введите корректный объём больше 0', 'error');
      return;
    }
    if (repeatCount < 2 || repeatCount > 50) {
      showToast('Количество копий должно быть от 2 до 50', 'error');
      return;
    }

    await sendDuplicateEvents({
      userId: selectedUserId,
      amount: parsedAmount,
      resourceType,
      repeatCount
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">🔁 Проверка идемпотентности</h3>

        <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
          Будет опубликовано несколько копий одного события с одинаковым <code>event_id</code>.
          Backend должен учесть только первую копию, остальные игнорируются (BR-04).
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Объём одной копии</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input-control"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.5"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Тип ресурса</label>
            <select
              className="input-control"
              value={resourceType}
              onChange={e => setResourceType(e.target.value as 'TRAFFIC' | 'MINUTES')}
            >
              <option value="TRAFFIC">Трафик (ГБ)</option>
              <option value="MINUTES">Минуты</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Количество копий</label>
            <input
              type="number"
              step="1"
              min="2"
              max="50"
              className="input-control"
              value={repeatCount}
              onChange={e => setRepeatCount(parseInt(e.target.value, 10) || 2)}
            />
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
              Отправить {repeatCount} копий
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
