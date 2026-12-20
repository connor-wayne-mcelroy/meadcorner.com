import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateMe } from '../../api/users';

export function useUpdateMe() {
    const queryClient = useQueryClient();
    
    return useMutation({
      mutationFn: updateMe,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['me'] });
      },
    });
  } 