import { useState, useEffect, useCallback } from 'react';
import { getPendingAttendance, markAsSynced, getPendingCount } from '../utils/offlineStorage';
import { syncOfflineAttendance } from '../services/api';
import toast from 'react-hot-toast';

export const useOfflineSync = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const updatePendingCount = useCallback(async () => {
    const count = await getPendingCount();
    setPendingCount(count);
  }, []);

  const syncPendingRecords = useCallback(async () => {
    if (!navigator.onLine) return;
    const pending = await getPendingAttendance();
    if (pending.length === 0) return;

    setIsSyncing(true);
    try {
      const { data } = await syncOfflineAttendance({ offlineRecords: pending });
      for (const result of data.results) {
        if (result.status === 'synced' || result.status === 'already_exists') {
          await markAsSynced(result.id);
        }
      }
      const synced = data.results.filter(r => r.status === 'synced').length;
      if (synced > 0) toast.success(`✅ ${synced} offline record(s) synced!`);
      await updatePendingCount();
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [updatePendingCount]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('🌐 Back online! Syncing offline data...');
      syncPendingRecords();
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.error('📵 You are offline. Attendance will be saved locally.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    updatePendingCount();
    return () => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); };
  }, [syncPendingRecords, updatePendingCount]);

  return { isOnline, pendingCount, isSyncing, syncPendingRecords, updatePendingCount };
};
