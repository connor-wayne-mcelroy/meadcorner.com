import { ensureOk, publicClient } from './honoClient';

export interface WallPost {
  batchId: number;
  name: string;
  description: string | null;
  photoUrl: string;
}

export const wallApi = {
  getWall: async (): Promise<WallPost[]> => {
    const res = await publicClient.wall.$get();
    await ensureOk(res, `Failed to fetch wall: ${res.status}`);
    const body = await res.json();
    // Server filters out items without a photo URL; cast preserves existing
    // UI contract where WallPost fields are non-null.
    if ('data' in body) return body.data as unknown as WallPost[];
    return [];
  },
};
