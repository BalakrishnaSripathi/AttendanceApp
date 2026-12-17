import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { removeStudentFingerprint } from '@/features/biometric/api';
import { getStaffStudents, removeStudentFace } from '@/features/staff/api';
import {
  biometricOptions,
  filterSummary,
  matchesRegistrationFilter,
  type BiometricFilter,
  type StatusFilter,
} from '@/features/staff/filters';
import { AsyncState } from '@/shared/components/AsyncState';
import { Avatar } from '@/shared/components/Avatar';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon } from '@/shared/components/Icon';
import { useAsync } from '@/shared/hooks/useAsync';
import { useGoBack } from '@/shared/navigation/useGoBack';
import { cardShadow, colors } from '@/shared/theme';
import type { StaffStudent } from '@/shared/types';
import { prettyDate } from '@/shared/utils/dates';

const MAX_WIDTH = 960;
const FACE_COLOR = colors.primary; // blue
const FINGERPRINT_COLOR = '#7B3FBF'; // purple

const typeIcons = { ALL: 'groups', FACE: 'faceScan', FINGERPRINT: 'fingerprint' } as const;

/** All enrolled students; staff manage face and fingerprint registration independently. */
export default function StaffFaceRegistrationList() {
  const goBack = useGoBack();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const state = useAsync<StaffStudent[]>(() => getStaffStudents());
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<BiometricFilter | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter | null>(null);
  // Only one student card is expanded at a time; all start collapsed.
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const firstFocus = useRef(true);
  const { reload } = state;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const students = useMemo(() => state.data ?? [], [state.data]);
  const counts = useMemo(() => {
    const fingerprintUnknown = students.some((student) => student.fingerprintStatus === 'ERROR');
    return {
      total: students.length,
      faceRegistered: students.filter((student) => student.faceRegistered).length,
      facePending: students.filter((student) => !student.faceRegistered).length,
      fingerprintRegistered: fingerprintUnknown
        ? null
        : students.filter((student) => student.fingerprintStatus === 'REGISTERED').length,
      fingerprintPending: fingerprintUnknown
        ? null
        : students.filter((student) => student.fingerprintStatus === 'PENDING').length,
    };
  }, [students]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return students.filter((student) => {
      if (!matchesRegistrationFilter(student, typeFilter, statusFilter)) return false;
      if (!needle) return true;
      return [student.name, student.studentId, student.email, student.mobile]
        .some((value) => value?.toLowerCase().includes(needle));
    });
  }, [students, search, typeFilter, statusFilter]);

  const confirmRemove = (title: string, message: string, onConfirm: () => void) => {
    // react-native-web's Alert.alert ignores buttons, so use window.confirm on web.
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`${title}\n\n${message}`) ?? true) onConfirm();
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onConfirm },
    ]);
  };

  const remove = (student: StaffStudent, kind: 'face' | 'fingerprint') => {
    const label = kind === 'face' ? 'face' : 'fingerprint';
    confirmRemove(
      `Remove ${label} registration`,
      `${student.name} will not be able to use ${label} attendance until registered again. The ${
        kind === 'face' ? 'fingerprint' : 'face'
      } registration is not affected.`,
      async () => {
        setBusyKey(`${kind}:${student.studentId}`);
        setError(null);
        setNotice(null);
        try {
          if (kind === 'face') await removeStudentFace(student.studentId);
          else await removeStudentFingerprint(student.studentId);
          setNotice(`${kind === 'face' ? 'Face' : 'Fingerprint'} registration removed for ${student.name}.`);
          reload();
        } catch (failure) {
          setError(failure instanceof Error ? failure.message : `Unable to remove ${label} registration`);
        } finally {
          setBusyKey(null);
        }
      },
    );
  };

  // Step 1 reveals step 2; choosing a different type clears the previous status.
  const chooseType = (next: BiometricFilter) => {
    if (next === typeFilter) return;
    try {
      LayoutAnimation.configureNext(LayoutAnimation.create(180, 'easeInEaseOut', 'opacity'));
    } catch {
      // Animation is cosmetic only.
    }
    setTypeFilter(next);
    setStatusFilter(null);
  };

  const toggleExpanded = (studentId: string) => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.create(180, 'easeInEaseOut', 'opacity'));
    } catch {
      // Animation is cosmetic only.
    }
    setExpandedId((current) => (current === studentId ? null : studentId));
  };

  const openFace = (student: StaffStudent, mode?: 'update') =>
    router.push(
      `/(staff)/register-face?studentId=${encodeURIComponent(student.studentId)}&name=${encodeURIComponent(student.name)}${mode ? `&mode=${mode}` : ''}` as never,
    );
  const openFingerprint = (student: StaffStudent) =>
    router.push(
      `/(staff)/register-fingerprint?studentId=${encodeURIComponent(student.studentId)}&name=${encodeURIComponent(student.name)}` as never,
    );

  // Three summary cards in one row at every width; never overflows.
  const contentWidth = Math.min(width, MAX_WIDTH) - 24;
  const columns = 3;
  const wide = width >= 640; // expanded panels side by side
  const gap = 10;
  const cardWidth = Math.floor((contentWidth - gap * (columns - 1)) / columns);

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader
        title="Face & Fingerprint Registration"
        subtitle="Manage student biometric registration"
        onBack={goBack}
      />

      <ScrollView
        contentContainerStyle={{ padding: 12, paddingBottom: 24 + insets.bottom, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.primary} />}>
        <View className="flex-row flex-wrap" style={{ gap }}>
          <Stat width={cardWidth} icon="groups" label="Total Students" value={counts.total} color={colors.primary} />
          <Stat width={cardWidth} icon="face" label="Face Registered" value={counts.faceRegistered} color={colors.success} />
          <Stat
            width={cardWidth}
            icon="fingerprint"
            label="Fingerprint Registered"
            value={counts.fingerprintRegistered}
            color={FINGERPRINT_COLOR}
          />
        </View>

        <View className="mt-4 flex-row items-center rounded-2xl border border-line bg-white px-3" style={cardShadow}>
          <Icon name="search" size={20} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, ID, email or mobile"
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            autoCorrect={false}
            className="ml-2 min-w-0 flex-1 py-3 text-sm text-ink"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} accessibilityLabel="Clear search" hitSlop={8}>
              <Icon name="close" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <View className="mt-3 rounded-2xl bg-white p-3" style={cardShadow}>
          <FilterGroup
            label="Biometric Type"
            options={biometricOptions.map((o) => ({ ...o, icon: typeIcons[o.key] }))}
            value={typeFilter}
            onChange={chooseType}
          />
          {typeFilter && typeFilter !== 'ALL' ? (
            <View className="mt-4">
              <FilterGroup
                label="Registration Status"
                options={[
                  { key: 'REGISTERED', label: 'Registered', dot: colors.success },
                  { key: 'NOT_REGISTERED', label: 'Not Registered', dot: colors.warning },
                ]}
                value={statusFilter}
                onChange={(next) => setStatusFilter(next as StatusFilter)}
              />
            </View>
          ) : null}
          <Text className="mt-3 text-[11px] text-muted">
            {typeFilter === 'ALL' ? (
              <>
                Selected: <Text className="font-semibold text-ink">All</Text>
                {` · ${visible.length} students`}
              </>
            ) : typeFilter && statusFilter ? (
              <>
                Selected: <Text className="font-semibold text-ink">{filterSummary(typeFilter, statusFilter)}</Text>
                {` · ${visible.length} of ${students.length} students`}
              </>
            ) : typeFilter ? (
              'Select a registration status to filter the list.'
            ) : (
              `Showing all ${visible.length} students. Select a biometric type to filter.`
            )}
          </Text>
        </View>

        {notice ? (
          <View className="mt-3 flex-row items-center rounded-2xl bg-white p-3" style={cardShadow}>
            <Icon name="check" size={20} color={colors.success} />
            <Text className="ml-2 min-w-0 flex-1 text-xs font-semibold text-ink">{notice}</Text>
          </View>
        ) : null}
        {error ? (
          <View className="mt-3 rounded-2xl px-3 py-2" style={{ backgroundColor: '#FDECEA' }}>
            <Text className="text-xs font-medium text-danger">{error}</Text>
          </View>
        ) : null}

        <View className="mt-4">
          <AsyncState
            loading={state.loading && !state.data}
            error={state.error}
            onRetry={reload}
            empty={!!state.data && visible.length === 0}
            emptyIcon="groups"
            emptyLabel={students.length === 0 ? 'No enrolled students found.' : 'No students match your search or filter.'}>
            <View className="gap-3">
              {visible.map((student) => {
                const expanded = expandedId === student.studentId;
                const faceStatus = student.faceRegistered ? 'REGISTERED' : 'PENDING';
                const faceDetail =
                  student.faceRegistered && student.registeredAt
                    ? `Registered ${prettyDate(student.registeredAt.slice(0, 10))}`
                    : undefined;
                const fingerprintDetail =
                  student.fingerprintStatus === 'REGISTERED'
                    ? `${student.fingerprintDevices} device${student.fingerprintDevices === 1 ? '' : 's'}${
                        student.fingerprintRegisteredAt
                          ? ` · ${prettyDate(student.fingerprintRegisteredAt.slice(0, 10))}`
                          : ''
                      }`
                    : undefined;
                return (
                  <View key={student.studentId} className="rounded-2xl bg-white p-3" style={cardShadow}>
                    <View className="flex-row items-start">
                      <Avatar uri={student.profileImage} name={student.name} size={40} />
                      <View className="ml-3 min-w-0 flex-1">
                        <Text className="text-sm font-bold text-ink">{student.name}</Text>
                        <Text className="text-xs text-muted">ID: {student.studentId}</Text>
                        {student.email ? (
                          <Text className="text-xs text-muted" numberOfLines={2}>
                            {student.email}
                          </Text>
                        ) : null}
                      </View>
                      <Pressable
                        onPress={() => toggleExpanded(student.studentId)}
                        accessibilityRole="button"
                        accessibilityLabel={expanded ? 'Collapse details' : 'Expand details'}
                        accessibilityState={{ expanded }}
                        hitSlop={8}
                        className="h-10 w-9 items-center justify-center">
                        <View style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }}>
                          <Icon name="chevronRight" size={22} color={colors.textMuted} />
                        </View>
                      </Pressable>
                    </View>

                    <View className="mt-2 flex-row" style={{ gap: 8 }}>
                      <RowAction
                        icon="face"
                        label="Face"
                        color={FACE_COLOR}
                        onPress={() => openFace(student, student.faceRegistered ? 'update' : undefined)}
                      />
                      <RowAction
                        icon="fingerprint"
                        label="Fingerprint"
                        color={FINGERPRINT_COLOR}
                        disabled={student.fingerprintStatus === 'ERROR'}
                        onPress={() => openFingerprint(student)}
                      />
                    </View>

                    <View className="mt-2 flex-row flex-wrap" style={{ columnGap: 12, rowGap: 2 }}>
                      <StatusChip label="Face" status={faceStatus} />
                      <StatusChip label="Fingerprint" status={student.fingerprintStatus} />
                    </View>

                    {expanded ? (
                      <View className="mt-3 border-t border-line pt-3" style={{ flexDirection: wide ? 'row' : 'column', gap: 10 }}>
                        <BiometricTile
                          wide={wide}
                          icon="face"
                          title="Face Registration"
                          accent={FACE_COLOR}
                          status={faceStatus}
                          detail={faceDetail}
                          busy={busyKey === `face:${student.studentId}`}
                          onRegister={() => openFace(student)}
                          onUpdate={() => openFace(student, 'update')}
                          onRemove={() => remove(student, 'face')}
                        />
                        <BiometricTile
                          wide={wide}
                          icon="fingerprint"
                          title="Fingerprint Registration"
                          accent={FINGERPRINT_COLOR}
                          status={student.fingerprintStatus}
                          detail={fingerprintDetail}
                          busy={busyKey === `fingerprint:${student.studentId}`}
                          onRegister={() => openFingerprint(student)}
                          onUpdate={() => openFingerprint(student)}
                          onRemove={() => remove(student, 'fingerprint')}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </AsyncState>
        </View>
      </ScrollView>
    </View>
  );
}

const statusStyle = {
  REGISTERED: { color: colors.success, label: 'Registered', icon: 'check' },
  PENDING: { color: colors.warning, label: 'Not registered', icon: 'pending' },
  ERROR: { color: colors.error, label: 'Status unavailable', icon: 'error' },
} as const;

/** One biometric (face or fingerprint): its own tile, status and Register / Update / Remove actions. */
function BiometricTile({
  wide,
  icon,
  title,
  accent,
  status,
  detail,
  busy,
  onRegister,
  onUpdate,
  onRemove,
}: {
  wide: boolean;
  icon: 'face' | 'fingerprint';
  title: string;
  accent: string;
  status: 'REGISTERED' | 'PENDING' | 'ERROR';
  detail?: string;
  busy: boolean;
  onRegister: () => void;
  onUpdate: () => void;
  onRemove: () => void;
}) {
  const style = statusStyle[status];
  return (
    <View className="rounded-2xl p-3" style={[{ backgroundColor: `${accent}12` }, wide ? { flex: 1 } : null]}>
      <View className="flex-row items-center">
        <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: `${accent}22` }}>
          <Icon name={icon} size={18} color={accent} />
        </View>
        <Text className="ml-2 text-sm font-bold" style={{ color: accent }}>
          {title}
        </Text>
      </View>
      <View className="mt-2 flex-row items-center">
        <Icon name={style.icon} size={14} color={style.color} />
        <Text className="ml-1 min-w-0 flex-1 text-xs font-semibold" style={{ color: style.color }} numberOfLines={1}>
          {style.label}
        </Text>
      </View>
      {detail ? (
        <Text className="mt-0.5 text-[11px] text-muted" numberOfLines={1}>
          {detail}
        </Text>
      ) : null}
      <View className="mt-3 flex-row" style={{ gap: 8 }}>
        {status === 'REGISTERED' ? (
          <>
            <TileButton label="Update" color={accent} filled disabled={busy} onPress={onUpdate} />
            <TileButton label="Remove" color={accent} loading={busy} onPress={onRemove} />
          </>
        ) : (
          <TileButton label="Register" color={accent} filled disabled={status === 'ERROR'} onPress={onRegister} />
        )}
      </View>
    </View>
  );
}

function TileButton({
  label,
  color,
  filled,
  disabled,
  loading,
  onPress,
}: {
  label: string;
  color: string;
  filled?: boolean;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
}) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={inactive ? undefined : onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="flex-1 items-center justify-center rounded-xl"
      style={{
        minHeight: 40,
        opacity: inactive ? 0.55 : 1,
        backgroundColor: filled ? color : colors.white,
        borderWidth: 1,
        borderColor: color,
      }}>
      <Text className="text-xs font-bold" style={{ color: filled ? colors.white : color }}>
        {loading ? '…' : label}
      </Text>
    </Pressable>
  );
}

function Stat({
  icon,
  label,
  value,
  color,
  width,
}: {
  icon: 'groups' | 'face' | 'fingerprint';
  label: string;
  value: number | null;
  color: string;
  width: number;
}) {
  return (
    <View className="items-center rounded-2xl bg-white px-1 py-3" style={[cardShadow, { width }]}>
      <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: `${color}1F` }}>
        <Icon name={icon} size={18} color={color} />
      </View>
      <Text className="mt-1 text-xl font-bold" style={{ color: value === null ? colors.textMuted : color }}>
        {value === null ? '—' : value}
      </Text>
      <Text className="mt-0.5 px-1 text-center text-[10px] font-medium leading-3 text-muted" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

/** Compact Face / Fingerprint button; the two share the row width equally. */
function RowAction({
  icon,
  label,
  color,
  disabled,
  onPress,
}: {
  icon: 'face' | 'fingerprint';
  label: string;
  color: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-w-0 flex-1 flex-row items-center justify-center rounded-xl"
      style={{ minHeight: 38, paddingHorizontal: 8, gap: 5, opacity: disabled ? 0.5 : 1, backgroundColor: `${color}1A` }}>
      <Icon name={icon} size={16} color={color} />
      <Text className="text-xs font-bold" style={{ color }} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Status line under the row: e.g. "Face Registered" (green) or "Fingerprint Not Registered" (orange). */
function StatusChip({ label, status }: { label: string; status: 'REGISTERED' | 'PENDING' | 'ERROR' }) {
  const style = statusStyle[status];
  const text = status === 'ERROR' ? `${label} status unavailable` : `${label} ${style.label}`;
  return (
    <View className="flex-row items-center">
      <Icon name={style.icon} size={13} color={style.color} />
      <Text className="ml-1 text-[11px] font-semibold" style={{ color: style.color }} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

/** A labelled row of content-width pill buttons (scrolls sideways if it cannot fit); one is selected. */
function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: T; label: string; icon?: 'groups' | 'faceScan' | 'fingerprint'; dot?: string }[];
  value: T | null;
  onChange: (next: T) => void;
}) {
  return (
    <View>
      <Text className="mb-1.5 text-sm font-semibold text-ink">{label}</Text>
      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
        {options.map((option) => {
          const selected = value === option.key;
          const tint = selected ? colors.white : colors.text;
          return (
            <Pressable
              key={option.key}
              onPress={() => onChange(option.key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className="flex-row items-center justify-center rounded-full"
              style={{
                minHeight: 38,
                paddingHorizontal: 12,
                paddingVertical: 6,
                flexGrow: 1,
                gap: 6,
                backgroundColor: selected ? colors.primary : '#F3F4F6',
                borderWidth: 1,
                borderColor: selected ? colors.primary : colors.border,
              }}>
              {option.icon ? <Icon name={option.icon} size={15} color={tint} /> : null}
              {option.dot ? (
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: option.dot }} />
              ) : null}
              <Text className="text-xs font-semibold" style={{ color: tint }}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
