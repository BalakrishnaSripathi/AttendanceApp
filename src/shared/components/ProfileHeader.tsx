import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Avatar } from '@/shared/components/Avatar';
import { GradientHeader, HeaderButton } from '@/shared/components/GradientHeader';
import { greeting } from '@/shared/utils/dates';

type ProfileHeaderProps = {
  name: string;
  idLabel: string;
  info?: string | null;
  imageUri?: string | null;
  onMenu: () => void;
  onLogout: () => void;
  /** Replaces the logout button (the role switcher for users with several roles; logout stays in the menu). */
  rightAction?: ReactNode;
};

/** Home dashboard header: menu, avatar, greeting, name, ID, course/office and logout. */
export function ProfileHeader({ name, idLabel, info, imageUri, onMenu, onLogout, rightAction }: ProfileHeaderProps) {
  return (
    <GradientHeader>
      <View className="flex-row items-center justify-between">
        <HeaderButton icon="menu" onPress={onMenu} label="Open menu" />
        <Text className="text-sm font-semibold tracking-wide text-white/90">MCP Attendance</Text>
        {rightAction ?? <HeaderButton icon="power" onPress={onLogout} label="Log out" />}
      </View>
      <View className="mt-5 flex-row items-center">
        <Avatar uri={imageUri} name={name} size={64} ring />
        <View className="ml-4 flex-1">
          <Text className="text-xs text-white/80">{greeting()},</Text>
          <Text className="mt-0.5 text-xl font-bold text-white" numberOfLines={1}>
            {name}
          </Text>
          <Text className="mt-1 text-xs font-medium text-white/85">{idLabel}</Text>
          {info ? (
            <Text className="mt-0.5 text-xs text-white/75" numberOfLines={1}>
              {info}
            </Text>
          ) : null}
        </View>
      </View>
    </GradientHeader>
  );
}
