import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { useAuth } from '@/shared/auth/AuthProvider';
import { homeRouteFor } from '@/shared/auth/AuthGate';
import { activeRoleOf, roleLabel, rolesOf, type AppRole } from '@/shared/auth/roles';
import { Icon } from '@/shared/components/Icon';
import { colors } from '@/shared/theme';

/** Header button showing the active role; lists the roles from the login response and switches between them. */
export function RoleSwitcher() {
  const { session, setActiveRole } = useAuth();
  const [open, setOpen] = useState(false);
  if (!session) return null;
  const active = activeRoleOf(session);

  const choose = async (role: AppRole) => {
    setOpen(false);
    if (role === active) return;
    await setActiveRole(role);
    router.replace(homeRouteFor({ ...session, activeRole: role }) as never);
  };

  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Switch role. Current role: ${roleLabel[active]}`}
        hitSlop={8}
        className="h-10 flex-row items-center justify-center rounded-full bg-white/20 px-3 active:bg-white/35">
        <Icon name="switchRole" size={18} color={colors.white} />
        <Text className="ml-1.5 text-xs font-bold text-white">{roleLabel[active]}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 items-center justify-center bg-black/40 px-8" onPress={() => setOpen(false)}>
          <Pressable className="w-full max-w-[360px] rounded-3xl bg-white p-4" onPress={() => undefined}>
            <Text className="mb-2 px-1 text-sm font-bold text-ink">Switch role</Text>
            {rolesOf(session).map((role) => (
              <Pressable
                key={role}
                onPress={() => void choose(role)}
                accessibilityRole="button"
                accessibilityState={{ selected: role === active }}
                className={`mt-2 flex-row items-center justify-between rounded-2xl border px-4 py-3 ${
                  role === active ? 'border-brand bg-brand-soft' : 'border-line bg-white'
                }`}>
                <Text className="text-sm font-semibold text-ink">{roleLabel[role]}</Text>
                {role === active ? <Icon name="check" size={20} color={colors.primary} /> : null}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
