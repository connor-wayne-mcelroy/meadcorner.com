import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  IconButton,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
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
} from '../api/comments';
import { OwnerBadge } from './OwnerBadge';
import { useAuth } from '../hooks/useAuth';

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

export function BatchComments({ batchId }: BatchCommentsProps) {
  const { currentUser } = useAuth();
  const signedIn = !!currentUser;
  const queryClient = useQueryClient();

  const [draft, setDraft] = useState('');
  const [submitError, setSubmitError] = useState<
    'username_required' | 'rate_limited' | 'generic' | null
  >(null);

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
      listComments(batchId, pageParam as CommentsCursor | undefined, signedIn),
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
      if (err instanceof UsernameRequiredError) {
        setSubmitError('username_required');
      } else if (err instanceof CommentRateLimitError) {
        setSubmitError('rate_limited');
      } else {
        setSubmitError('generic');
      }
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
    !signedIn ||
    createMutation.isPending ||
    trimmedLength === 0 ||
    trimmedLength > 2000;

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
        Comments
      </Typography>

      {signedIn ? (
        <Box sx={{ mb: 3 }}>
          <TextField
            multiline
            minRows={2}
            fullWidth
            placeholder="Share your thoughts on this batch..."
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (submitError) setSubmitError(null);
            }}
            slotProps={{ htmlInput: { maxLength: 2000 } }}
            disabled={createMutation.isPending}
          />
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mt: 1 }}
          >
            <Typography variant="caption" color="text.secondary">
              {draft.length}/2000
            </Typography>
            <Button
              variant="contained"
              size="small"
              onClick={() => createMutation.mutate(draft.trim())}
              disabled={submitDisabled}
            >
              {createMutation.isPending ? <CircularProgress size={18} /> : 'Post'}
            </Button>
          </Stack>
          {submitError === 'username_required' && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Set a username on your profile first.{' '}
              <Link component={RouterLink} to="/account">
                Go to profile settings
              </Link>
              .
            </Alert>
          )}
          {submitError === 'rate_limited' && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              You&apos;ve posted a lot of comments recently — give it a few minutes.
            </Alert>
          )}
          {submitError === 'generic' && (
            <Alert severity="error" sx={{ mt: 2 }}>
              Could not post your comment. Try again.
            </Alert>
          )}
        </Box>
      ) : (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Link component={RouterLink} to="/signin">
            Sign in
          </Link>{' '}
          to join the conversation.
        </Alert>
      )}

      {isPending ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
          <CircularProgress size={28} />
        </Box>
      ) : isError ? (
        <Alert severity="error">Could not load comments.</Alert>
      ) : allComments.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
          No comments yet. Be the first.
        </Typography>
      ) : (
        <Stack divider={<Divider flexItem />} spacing={2}>
          {allComments.map((comment) => (
            <Box key={comment.id}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <OwnerBadge owner={comment.author} size="sm" />
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="caption" color="text.secondary">
                    {formatTimestamp(comment.createdAt)}
                  </Typography>
                  {comment.viewerCanDelete && (
                    <IconButton
                      size="small"
                      onClick={() => deleteMutation.mutate(comment.id)}
                      disabled={deleteMutation.isPending}
                      aria-label="Delete comment"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              </Stack>
              <Typography
                variant="body2"
                sx={{ mt: 1, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}
              >
                {comment.content}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}

      {hasNextPage && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Button
            size="small"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? <CircularProgress size={16} /> : 'Load more'}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default BatchComments;
