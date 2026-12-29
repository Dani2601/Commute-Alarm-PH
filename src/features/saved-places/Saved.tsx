import React from 'react';
import { Plus } from 'lucide-react-native';
import { Page, Places, Button } from '../../components/ui';
import { usePreview } from '../../store';
import { useNav } from '../../navigation/types';

export function Saved() {
  const saved = usePreview(s => s.saved),
    nav = useNav();
  return (
    <Page title="Saved Places">
      <Places
        items={saved}
        empty="Choose a destination and tap Save place to keep it here."
      />
      <Button
        title="Find a place"
        icon={Plus}
        onPress={() => nav.navigate('Search')}
      />
    </Page>
  );
}
