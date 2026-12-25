import { QrCode, Receipt } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '../../../components/ui/PageHeader';
import { SearchInput } from '../../../components/ui/SearchInput';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { CheckInsPanel } from '../components/CheckInsPanel';
import { PurchasesPanel } from '../components/PurchasesPanel';
import { useAdminCheckIns, useAdminPurchases } from '../hooks/useAdminRecords';

type OperationsTab = 'purchases' | 'checkins';

export function SystemAdminOperationsPage() {
  const [activeTab, setActiveTab] = useState<OperationsTab>('purchases');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // Only the totals are needed here, for the tab labels.
  const { data: purchases } = useAdminPurchases({ page_size: 1 });
  const { data: checkIns } = useAdminCheckIns({ page_size: 1 });
  const search = useDebouncedValue(searchQuery.trim());
  const Panel = activeTab === 'purchases' ? PurchasesPanel : CheckInsPanel;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchases & Check-ins"
        description="System Admin: Inspect all ticket purchases and gate check-in records across the platform."
      />

      {feedback ? (
        <Toast
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div
          role="tablist"
          aria-label="System operations sections"
          className="flex items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'purchases'}
            onClick={() => setActiveTab('purchases')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'purchases'
                ? 'bg-navy text-white'
                : 'bg-surface-card border border-outline-variant text-ink-muted hover:text-ink'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Purchases ({purchases?.count ?? 0})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checkins'}
            onClick={() => setActiveTab('checkins')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'checkins'
                ? 'bg-navy text-white'
                : 'bg-surface-card border border-outline-variant text-ink-muted hover:text-ink'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Check-ins ({checkIns?.count ?? 0})</span>
          </button>
        </div>

        <div className="flex sm:flex-1 sm:max-w-md">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            label="Search system operations"
            placeholder={
              activeTab === 'purchases'
                ? 'Search purchases by attendee, event, or ID...'
                : 'Search check-ins by ticket UUID, attendee, or staff...'
            }
          />
        </div>
      </div>

      <Panel search={search} onResult={setFeedback} />
    </div>
  );
}
