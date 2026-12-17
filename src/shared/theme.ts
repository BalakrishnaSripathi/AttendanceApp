// Single source of truth for the app's color palette.
export const colors = {
  primary: '#1769AA',
  secondary: '#087DB5',
  teal: '#159B9D',
  background: '#F7F8FA',
  card: '#FFFFFF',
  text: '#202124',
  textMuted: '#858B96',
  border: '#E8EBF0',
  success: '#36A852',
  warning: '#F5A623',
  error: '#E74C3C',
  holiday: '#8E44AD',
  iconBg: '#E8F3FA',
  white: '#FFFFFF',
} as const;

// Blue → teal brand gradient used by every header.
export const brandGradient = [colors.primary, colors.secondary, colors.teal] as const;

export const cardShadow = {
  shadowColor: '#1769AA',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.08,
  shadowRadius: 12,
  elevation: 3,
} as const;
