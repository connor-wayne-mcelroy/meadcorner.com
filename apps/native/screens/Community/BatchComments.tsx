import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import { Icon } from '@/components/ui/Icon';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CommentRateLimitError,
  UsernameRequiredError,
  createComment,
  deleteComment,
  listComments,
  type BatchComment,
  type CommentsCursor,
  type CommentsPage,
} from '@/api/comments';
import { OwnerBadge } from '@/components/OwnerBadge';

interface BatchCommentsProps {
  batchId: number;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

type SubmitError = 'username_required' | 'rate_limited' | 'generic' | null;

export function BatchComments({ batchId }: BatchCommentsProps) {
  const theme = useAppTheme();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const [submitError, setSubmitError] = useState<SubmitError>(null);

  const queryKey = ['batch-comments', batchId];

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
    isError,
  } = useInfiniteQuery<CommentsPage>({
    queryKey,
    queryFn: ({ pageParam }) =>
      listComments(batchId, pageParam as CommentsCursor | undefined, true),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const createMutation = useMutation({
    mutationFn: (content: string) => createComment(batchId, content),
    onSuccess: (created) => {
      setDraft('');
      setSubmitError(null);
      queryClient.setQueryData<{ pages: CommentsPage[]; pageParams: unknown[] } | undefined>(
        queryKey,
        (prev) => {
          if (!prev) {
            return {
              pages: [{ items: [created], nextCursor: null }],
              pageParams: [undefined],
            };
          }
          const [firstPage, ...rest] = prev.pages;
          return {
            ...prev,
            pages: [
              { ...firstPage, items: [created, ...firstPage.items] },
              ...rest,
            ],
          };
        }
      );
    },
    onError: (err) => {
      if (err instanceof UsernameRequiredError) setSubmitError('username_required');
      else if (err instanceof CommentRateLimitError) setSubmitError('rate_limited');
      else setSubmitError('generic');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => deleteComment(batchId, commentId),
    onSuccess: (_void, commentId) => {
      queryClient.setQueryData<{ pages: CommentsPage[]; pageParams: unknown[] } | undefined>(
        queryKey,
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.filter((c) => c.id !== commentId),
            })),
          };
        }
      );
    },
  });

  const allComments: BatchComment[] = data?.pages.flatMap((p) => p.items) ?? [];
  const trimmedLength = draft.trim().length;
  const submitDisabled =
    createMutation.isPending || trimmedLength === 0 || trimmedLength > 2000;

  const composer = (
    <View style={styles.composer}>
      <FormField
        multiline
        numberOfLines={3}
        maxLength={2000}
        placeholder="Share your thoughts..."
        value={draft}
        onChangeText={(text) => {
          setDraft(text);
          if (submitError) setSubmitError(null);
        }}
        containerStyle={{ paddingHorizontal: 0 }}
        frameStyle={{ borderColor: theme.colors.outline }}
        disabled={createMutation.isPending}
      />
      <View style={styles.composerFooter}>
        <AppText style={{ fontSize: 12, color: theme.colors.muted }}>
          {draft.length}/2000
        </AppText>
        <ActionButton
          title="Post"
          compact
          disabled={submitDisabled}
          loading={createMutation.isPending}
          onPress={() => createMutation.mutate(draft.trim())}
        />
      </View>
      {submitError === 'username_required' && (
        <Pressable onPress={() => router.push('/(app)/settings')}>
          <AppText style={[styles.errorText, { color: theme.colors.primary }]}>
            Set a username on your profile first. Tap to open settings.
          </AppText>
        </Pressable>
      )}
      {submitError === 'rate_limited' && (
        <AppText style={[styles.errorText, { color: theme.colors.warning }]}>
          You&apos;ve posted a lot of comments recently — give it a few minutes.
        </AppText>
      )}
      {submitError === 'generic' && (
        <AppText style={[styles.errorText, { color: theme.colors.error }]}>
          Could not post your comment. Try again.
        </AppText>
      )}
    </View>
  );

  const renderItem = ({ item: comment }: { item: BatchComment }) => (
    <View style={[styles.row, { borderBottomColor: theme.colors.divider }]}>
      <View style={styles.rowHeader}>
        <OwnerBadge owner={comment.author} size="sm" />
        <View style={styles.rowHeaderRight}>
          <AppText style={{ fontSize: 12, color: theme.colors.muted }}>
            {formatTimestamp(comment.createdAt)}
          </AppText>
          {comment.viewerCanDelete && (
            <Pressable
              onPress={() => deleteMutation.mutate(comment.id)}
              disabled={deleteMutation.isPending}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Delete comment"
            >
              <Icon
                name="delete-outline"
                type="material"
                size={20}
                color={theme.colors.muted}
              />
            </Pressable>
          )}
        </View>
      </View>
      <AppText
        style={{
          marginTop: 8,
          color: theme.colors.text,
          fontSize: 14,
          lineHeight: 20,
        }}
      >
        {comment.content}
      </AppText>
    </View>
  );

  const listEmpty = isPending ? (
    <View style={styles.center}>
      <ActivityIndicator color={theme.colors.primary} />
    </View>
  ) : isError ? (
    <AppText style={[styles.centerText, { color: theme.colors.error }]}>
      Could not load comments.
    </AppText>
  ) : (
    <AppText style={[styles.centerText, { color: theme.colors.muted }]}>
      No comments yet. Be the first.
    </AppText>
  );

  const listFooter = isFetchingNextPage ? (
    <View style={styles.footerLoader}>
      <ActivityIndicator color={theme.colors.primary} />
    </View>
  ) : null;

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <FlatList
        data={allComments}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={composer}
        ListEmptyComponent={listEmpty}
        ListFooterComponent={listFooter}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  composer: {
    marginBottom: 12,
  },
  composerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -8,
  },
  errorText: {
    marginTop: 8,
    fontSize: 13,
  },
  center: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    paddingVertical: 24,
    textAlign: 'center',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  row: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
