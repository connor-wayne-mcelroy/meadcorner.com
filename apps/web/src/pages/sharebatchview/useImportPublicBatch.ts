import { useMutation } from '@tanstack/react-query';
import { importPublicBatch } from '../../api/batches';

export function useImportPublicBatch(publicBatchId: string | undefined) {
  return useMutation({
    mutationFn: async () => {
      if (!publicBatchId) throw new Error('Missing public batch id');
      return await importPublicBatch(publicBatchId);
    }
  });
}

