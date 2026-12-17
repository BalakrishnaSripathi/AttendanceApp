import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cardShadow } from '@/shared/theme';

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-2xl bg-white p-4 ${className ?? ''}`} style={cardShadow}>
      {children}
    </View>
  );
}
