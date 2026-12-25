import type { SelectOption } from '../../components/ui/Select';
import { ROLE_LABELS } from '../auth/utils/roles';

export const ROLE_OPTIONS: readonly SelectOption[] = Object.entries(
  ROLE_LABELS,
).map(([value, label]) => ({ value, label }));
