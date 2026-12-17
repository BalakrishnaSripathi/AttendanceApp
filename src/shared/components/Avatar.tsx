import { useState } from 'react';
import { Image, Text, View } from 'react-native';

import { colors } from '@/shared/theme';

type AvatarProps = {
  uri?: string | null;
  name?: string;
  size?: number;
  ring?: boolean;
};

function initials(name?: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

/** Profile photo from the API, falling back to initials when missing or broken. */
export function Avatar({ uri, name, size = 56, ring = false }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const usable = !!uri && /^https?:\/\//.test(uri) && !failed;
  const style = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: ring ? 2 : 0,
    borderColor: 'rgba(255,255,255,0.85)',
  };

  if (usable) {
    return <Image source={{ uri: uri! }} style={style} onError={() => setFailed(true)} />;
  }
  return (
    <View style={[style, { backgroundColor: colors.iconBg }]} className="items-center justify-center">
      <Text style={{ color: colors.primary, fontSize: size * 0.36, fontWeight: '700' }}>
        {initials(name)}
      </Text>
    </View>
  );
}
