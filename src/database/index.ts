import {
  open,
  IOS_LIBRARY_PATH,
  ANDROID_DATABASE_PATH,
} from '@op-engineering/op-sqlite';
import { Platform } from 'react-native';
import { createDatabaseService } from './service';

export const getDatabase = createDatabaseService(() => {
  const db = open({
    name: 'parapo.sqlite',
    location: Platform.OS === 'ios' ? IOS_LIBRARY_PATH : ANDROID_DATABASE_PATH,
  });
  return {
    execute: db.execute,
    close: db.close,
    transaction: work => db.transaction(tx => work(tx.execute)),
  };
});
