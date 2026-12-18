import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Zap,
  type LucideIcon
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { NavigationTab } from '../types';

interface NavItemConfig {
  id: NavigationTab;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Дашборд', icon: LayoutDashboard },
  { id: 'time', label: 'Управление временем', icon: Clock },
  { id: 'events', label: 'Эмуляция событий', icon: Zap },
  { id: 'tariffs', label: 'Справочники', icon: BookOpen }
];

const COLLAPSED_STORAGE_KEY = 'generator_sidebar_collapsed';

export const Sidebar: React.FC = () => {
  const { currentTab, setCurrentTab } = useAdmin();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, String(collapsed));
    } catch {
      // Storage can be unavailable in private browsing mode.
    }
  }, [collapsed]);

  return (
    <aside className={`app-sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand logo */}
      <div className="sidebar-logo-area">
        {!collapsed && (
          <>
            <div className="tinkoff-logo-box">T</div>
            <span className="sidebar-logo-text">Админ-панель</span>
          </>
        )}
        <button
          type="button"
          className="sidebar-toggle"
          onClick={() => setCollapsed(value => !value)}
          title={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
          aria-label={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      {/* Navigation menu */}
      <nav className="sidebar-nav" aria-label="Основная навигация">
        {NAV_ITEMS.map(item => {
          const isActive = currentTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setCurrentTab(item.id)}
              title={collapsed ? item.label : undefined}
              aria-label={item.label}
            >
              <Icon className="nav-item-icon" size={20} strokeWidth={2} aria-hidden="true" />
              <span className="nav-item-label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Version footer */}
      <div className="sidebar-footer">
        Версия 1.0.0
      </div>
    </aside>
  );
};
