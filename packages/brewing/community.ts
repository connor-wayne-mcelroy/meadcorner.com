type CommunityRow = { id: number; viewerHasLiked?: boolean | null; likeCount?: number | null };

export function applyLike<T extends CommunityRow>(rows: T[], id: number, liked: boolean) {
  return rows.map((row) => {
    if (row.id !== id || (row.viewerHasLiked ?? false) === liked) return row;
    return {
      ...row,
      viewerHasLiked: liked,
      likeCount: Math.max(0, (row.likeCount ?? 0) + (liked ? 1 : -1)),
    };
  });
}

// Keep unrelated updates made while this request was in flight.
export function restoreLike<T extends CommunityRow>(rows: T[], previous: T) {
  return rows.map((row) =>
    row.id === previous.id
      ? { ...row, viewerHasLiked: previous.viewerHasLiked, likeCount: previous.likeCount }
      : row
  );
}
