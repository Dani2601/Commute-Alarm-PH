import React, { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useAppDispatch } from '../store';
import { restore } from '../store/persistence';
import { blue, useThemeVariables } from '../theme';
import { Button } from './ui';

export function StorageGate({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const variables = useThemeVariables();
  useEffect(() => {
    if (status !== 'loading') return;
    let active = true;
    dispatch(restore).then(ok => {
      if (active) setStatus(ok ? 'ready' : 'error');
    });
    return () => {
      active = false;
    };
  }, [dispatch, status]);
  if (status === 'ready') return <>{children}</>;
  return (
    <View
      style={variables}
      className="flex-1 justify-center gap-4 bg-canvas px-6"
    >
      {status === 'loading' ? (
        <ActivityIndicator
          accessibilityLabel="Loading saved data"
          color={blue}
        />
      ) : (
        <>
          <Text className="text-center font-poppins-bold text-xl text-ink">
            Couldn’t load your saved data
          </Text>
          <Text className="text-center font-poppins text-muted">
            Check your device storage and try again.
          </Text>
          <Button title="Try again" onPress={() => setStatus('loading')} />
        </>
      )}
    </View>
  );
}
