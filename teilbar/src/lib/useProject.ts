import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadProject, type ProjectData } from './api';
import { useAuth } from './auth';
import { errorText } from './supabase';

/** Lädt ein Projekt mit allem Drum und Dran, jedes Mal wenn der Bildschirm sichtbar wird. */
export function useProject(projectId: string) {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const [data, setData] = useState<ProjectData | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setData(await loadProject(projectId, userId));
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
  }, [projectId, userId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, error, reload };
}
