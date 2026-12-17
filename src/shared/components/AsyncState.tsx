import type { ReactNode } from 'react';

import { AppButton } from '@/shared/components/AppButton';
import { EmptyState } from '@/shared/components/EmptyState';
import type { IconName } from '@/shared/components/Icon';
import { LoadingIndicator } from '@/shared/components/LoadingIndicator';

type AsyncStateProps = {
  loading: boolean;
  error: string | null;
  empty?: boolean;
  emptyLabel?: string;
  emptyIcon?: IconName;
  onRetry?: () => void;
  children: ReactNode;
};

/** Standard loading / error / empty handling around API-driven content. */
export function AsyncState({
  loading,
  error,
  empty = false,
  emptyLabel = 'Nothing here yet',
  emptyIcon = 'info',
  onRetry,
  children,
}: AsyncStateProps) {
  if (loading) {
    return <LoadingIndicator />;
  }
  if (error) {
    return (
      <EmptyState
        tone="error"
        icon="error"
        title="Something went wrong"
        message={error}
        action={
          onRetry ? (
            <AppButton label="Try again" variant="outline" size="sm" fullWidth={false} onPress={onRetry} />
          ) : undefined
        }
      />
    );
  }
  if (empty) {
    return <EmptyState icon={emptyIcon} title={emptyLabel} />;
  }
  return <>{children}</>;
}
