import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-xl bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xl border border-blue-700 animate-bounce">
      <WifiOff className="w-4 h-4 text-blue-200" />
      <span>Mode hors ligne actif — Données en cache local utilisées</span>
    </div>
  );
};
