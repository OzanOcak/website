import axiosInstance from "@/utils/AxiosInterceptor";
import { useMutation } from "@tanstack/react-query";

// Function to delete a user by ID
const deleteUser = async (userId: string): Promise<void> => {
  await axiosInstance.delete(`/admin/${userId}`);
};

// Custom hook for deleting a user
export const useDeleteUser = () => {
  return useMutation<void, Error, string>({
    mutationFn: deleteUser, // Specify the mutation function here
  });
};
