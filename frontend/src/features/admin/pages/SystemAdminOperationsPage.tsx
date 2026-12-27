import { Receipt, TicketCheck } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { PageHeader } from '../../../components/ui/PageHeader';
import { Button } from '../../../components/ui/Button';
import { SearchInput } from '../../../components/ui/SearchInput';
import { Toast, type Feedback } from '../../../components/ui/Toast';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { CheckInsPanel } from '../components/CheckInsPanel';
import { PurchasesPanel } from '../components/PurchasesPanel';
import { useAdminCheckIns, useAdminPurchases } from '../hooks/useAdminRecords';

type OperationsTab = 'purchases' | 'checkins';

export function SystemAdminOperationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: OperationsTab =
    searchParams.get('tab') === 'checkins' ? 'checkins' : 'purchases';
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function setActiveTab(tab: OperationsTab) {
    setSearchParams(tab === 'checkins' ? { tab: 'checkins' } : {}, {
      replace: true,
    });
  }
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
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === 'purchases'}
            onClick={() => setActiveTab('purchases')}
            variant={activeTab === 'purchases' ? 'primary' : 'outline'}
            size="sm"
          >
            <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Purchases ({purchases?.count ?? 0})</span>
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checkins'}
            onClick={() => setActiveTab('checkins')}
            variant={activeTab === 'checkins' ? 'primary' : 'outline'}
            size="sm"
          >
            <TicketCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Check-ins ({checkIns?.count ?? 0})</span>
          </Button>
        </div>

        <div className="flex sm:flex-1 sm:max-w-md">
          <SearchInput
            className="flex-1"
            value={searchQuery}
            onValueChange={setSearchQuery}
            ariaLabel="Search system operations"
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
