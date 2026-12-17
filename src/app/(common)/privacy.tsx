import { ScrollView, Text, View } from 'react-native';

import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon, type IconName } from '@/shared/components/Icon';
import { cardShadow, colors } from '@/shared/theme';
import { useGoBack } from '@/shared/navigation/useGoBack';

// Describes how this app actually handles data (see face-attendance backend module).
const sections: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'face',
    title: 'Face data',
    body: 'When you register, a mathematical face template is created from your camera images. The template is encrypted before it is stored on the MCP server. Camera photos are used only for the verification in progress and are not stored.',
  },
  {
    icon: 'privacy',
    title: 'Consent',
    body: 'Face registration only starts after you give biometric consent. You can remove your registration at any time from your profile, which revokes the stored template.',
  },
  {
    icon: 'location',
    title: 'Location',
    body: 'Your location is read only while marking attendance, to confirm you are at the class location set by your instructor.',
  },
  {
    icon: 'share',
    title: 'App logs',
    body: 'The app keeps a short in-memory log of errors to help support. It is shared only when you choose “Share App Logs”, and never includes passwords, tokens or photos.',
  },
];

export default function PrivacyScreen() {
  const goBack = useGoBack();
  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Privacy & Policy" onBack={goBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}>
        {sections.map((section) => (
          <View key={section.title} className="rounded-2xl bg-white p-4" style={cardShadow}>
            <View className="flex-row items-center">
              <Icon name={section.icon} size={20} color={colors.primary} />
              <Text className="ml-2 text-sm font-semibold text-ink">{section.title}</Text>
            </View>
            <Text className="mt-2 text-xs leading-5 text-muted">{section.body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
