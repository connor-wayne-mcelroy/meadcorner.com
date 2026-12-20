import { BatchComments } from '@/screens/Community/BatchComments';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

export default function PublicBatchCommentsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const batchId = id ? Number(id) : NaN;
  if (!Number.isFinite(batchId)) return null;
  return <BatchComments batchId={batchId} />;
}
