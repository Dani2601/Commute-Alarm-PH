import { Text } from 'react-native';
import React from 'react';
import { Page, Places } from '../../components/ui';
import { usePreview } from '../../store';

export function History() {
  const history = usePreview(s => s.history);
  return (
    <Page title="Trip History">
      <Text className="font-poppins text-[15px] text-muted">
        Select a sample trip to preview it again.
      </Text>
      <Places items={history} />
    </Page>
  );
}
