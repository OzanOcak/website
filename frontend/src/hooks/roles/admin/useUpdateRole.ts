import axiosInstance from "@/utils/AxiosInterceptor";
import { useMutation } from "@tanstack/react-query";

const updateUserRole = async (
  userId: string,
  newRole: string,
): Promise<void> => {
  await axiosInstance.patch(`/admin/${userId}/role`, { newRole });
};

// Custom hook for deleting a user
export const useUpdateUserRole = () => {
  return useMutation<void, Error, { userId: string; newRole: string }>({
    mutationFn: ({ userId, newRole }) => updateUserRole(userId, newRole), // Specify the mutation function here
  });
};
