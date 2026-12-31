import { useText } from '../../language';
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
import { Shortcuts, EditShortcuts } from '../../components/Shortcuts';
import { EmptyState } from '../../components/EmptyState';

import { useNav } from '../../navigation/types';
import { useColors } from '../../theme';

export function Saved() {
  const t = useText();
  const saved = usePreview(s => s.saved),
    dispatch = useAppDispatch(),
    c = useColors(),
    nav = useNav();
  const find = () => nav.navigate('Search');
  return (
    <Page>
      <BrandHeader />
      <View className="flex-row items-center justify-between">
        <Text className={pageTitle}>{t('Saved Places')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Add a place')}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary active:opacity-60"
          onPress={find}
        >
          <Plus size={24} color="white" />
        </Pressable>
      </View>
      <View className="flex-row justify-between items-center">
        <Text className={heading}>{t('Shortcuts')}</Text>
        <EditShortcuts />
      </View>
      <Shortcuts />
      {saved.length ? (
        <>
          <Text className={heading}>{t('Other saved places')}</Text>
          <Places
            items={saved}
            icon={Bookmark}
            renderAction={p => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Manage') + ' ' + p.name}
                className="h-11 w-11 items-center justify-center active:opacity-60"
                onPress={() =>
                  Alert.alert(p.name, p.area, [
                    {
                      text: t('Edit'),
                      onPress: () => nav.navigate('EditPlace', { place: p }),
                    },
                    { text: t('Cancel'), style: 'cancel' },
                    {
                      text: t('Remove from saved'),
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
      <Button title={t('Find a place')} icon={Search} onPress={find} />
    </Page>
  );
}
