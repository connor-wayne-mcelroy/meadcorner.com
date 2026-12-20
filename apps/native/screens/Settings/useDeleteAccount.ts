import { deleteUser } from "@/api/users";
import { auth } from "@/firebaseConfig";
import { useErrorHandler } from "@/hooks/useErrorHandler";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const useDeleteAccount = () => {
    const queryClient = useQueryClient();
    const handleError = useErrorHandler();

    return useMutation({
        mutationFn: deleteUser,
        onSuccess: async () => {
            // Clear all queries from cache
            queryClient.clear();

            // Sign out from Firebase
            await auth.signOut();
        },
        onError: handleError,
    });
}; 