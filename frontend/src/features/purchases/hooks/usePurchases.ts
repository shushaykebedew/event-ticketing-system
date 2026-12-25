import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ApiClientError } from '../../../lib/api/errors';
import { MY_TICKETS_QUERY_KEY } from '../../tickets/hooks/useMyTickets';
import {
  createPurchaseRequest,
  processSimulatedPaymentRequest,
} from '../api/purchasesApi';
import type {
  CreatePurchaseInput,
  PaymentAttempt,
  ProcessPaymentInput,
  Purchase,
} from '../types';

export function useCreatePurchase() {
  return useMutation<Purchase, ApiClientError, CreatePurchaseInput>({
    mutationFn: createPurchaseRequest,
  });
}

export function useProcessSimulatedPayment() {
  const queryClient = useQueryClient();

  return useMutation<PaymentAttempt, ApiClientError, ProcessPaymentInput>({
    mutationFn: processSimulatedPaymentRequest,
    onSuccess: (attempt) => {
      if (attempt.purchase_status === 'succeeded') {
        void queryClient.invalidateQueries({ queryKey: MY_TICKETS_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: ['events'] });
      }
    },
  });
}
