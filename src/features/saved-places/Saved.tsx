import React from 'react';
import { Alert, Pressable, View, Text } from 'react-native';
import { Bookmark, Ellipsis, Plus, Search } from 'lucide-react-native';
import { useAppDispatch, usePreview } from '../../store';
import { setBookmark } from '../../store/persistence';
import {
  BrandHeader,
  Page,
  Places,
  Button,
  heading,
  pageTitle,
} from '../../components/ui';
import { Shortcuts } from '../../components/Shortcuts';
import { EmptyState } from '../../components/EmptyState';

import { useNav } from '../../navigation/types';
import { useColors } from '../../theme';

export function Saved() {
  const saved = usePreview(s => s.saved),
    dispatch = useAppDispatch(),
    c = useColors(),
    nav = useNav();
  const find = () => nav.navigate('Search');
  return (
    <Page>
      <BrandHeader />
      <View className="flex-row items-center justify-between">
        <Text className={pageTitle}>Saved Places</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a place"
          className="h-11 w-11 items-center justify-center rounded-full bg-primary active:opacity-60"
          onPress={find}
        >
          <Plus size={24} color="white" />
        </Pressable>
      </View>
      <Text className={heading}>Shortcuts</Text>
      <Shortcuts />
      {saved.length ? (
        <>
          <Text className={heading}>Other saved places</Text>
          <Places
            items={saved}
            icon={Bookmark}
            renderAction={p => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Manage ' + p.name}
                className="h-11 w-11 items-center justify-center active:opacity-60"
                onPress={() =>
                  Alert.alert(p.name, p.area, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Remove from saved',
                      style: 'destructive',
                      onPress: () => dispatch(setBookmark(p, false)),
                    },
                  ])
                }
              >
                <Ellipsis size={23} color={c.muted} />
              </Pressable>
            )}
          />
        </>
      ) : (
        <EmptyState kind="saved" />
      )}
      <Button title="Find a place" icon={Search} onPress={find} />
    </Page>
  );
}
