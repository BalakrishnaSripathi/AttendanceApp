import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { LeaveCalendar } from '@/features/leaves/components/LeaveCalendar';
import { Icon } from '@/shared/components/Icon';
import { colors } from '@/shared/theme';
import { numericDate } from '@/shared/utils/dates';

type DateFieldProps = {
  label: string;
  value: string | null;
  onChange: (iso: string) => void;
  minDate?: string;
  placeholder?: string;
};

/** Tappable date input that opens a calendar picker (no native date-picker dependency). */
export function DateField({ label, value, onChange, minDate, placeholder = 'Select date' }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  return (
    <View className="flex-1">
      <Text className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        className="flex-row items-center rounded-xl border border-line bg-white px-3 py-3">
        <Icon name="calendar" size={18} color={colors.primary} />
        <Text className={`ml-2 text-sm ${value ? 'text-ink' : 'text-muted'}`}>
          {value ? numericDate(value) : placeholder}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 items-center justify-center bg-black/40 px-6" onPress={() => setOpen(false)}>
          <Pressable className="w-full rounded-3xl bg-white p-5" onPress={() => undefined}>
            <Text className="mb-3 text-sm font-semibold text-ink">{label}</Text>
            <LeaveCalendar
              selected={value}
              minDate={minDate}
              showLegend={false}
              onSelect={(iso) => {
                onChange(iso);
                setOpen(false);
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
