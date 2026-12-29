import React from 'react';
import { Image, Text, View, useWindowDimensions } from 'react-native';

// Move the type above the artwork when larger text needs more space.
export function Jeepney({ filipino = false }: { filipino?: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 355;
  return (
    <View className="overflow-hidden rounded-[20px] bg-skyPanel">
      <View className={stacked ? 'px-4 pt-3' : 'absolute left-4 top-3 z-10'}>
        <Text className="font-poppins-bold text-[23px] text-skyTitle">
          Saan ang biyahe?
        </Text>
        <Text className="font-poppins-medium text-[14px] text-skySubtitle">
          {filipino ? 'Huwag lumampas sa babaan.' : 'Never miss your stop.'}
        </Text>
      </View>
      <View className="w-full aspect-[1.89]">
        <Image
          source={require('../assets/images/jeepney.png')}
          accessible={false}
          className="h-full w-full"
          resizeMode="cover"
        />
      </View>
    </View>
  );
}
