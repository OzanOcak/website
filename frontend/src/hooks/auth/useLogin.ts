import { useStore } from "@/stores/useAuthStore";
import axiosInstance from "@/utils/AxiosInterceptor";
import { redirectUser } from "@/utils/routing";
import { useMutation } from "@tanstack/react-query";
import { jwtDecode } from "jwt-decode";
import { useRouter } from "next/navigation";

// Define the shape of the login data
type LoginData = {
  email: string;
  password: string;
};

// Function to handle user login
const loginUser = async (data: LoginData): Promise<void> => {
  const response = await axiosInstance.post("/login", data, {
    withCredentials: true,
  });

  const authHeader =
    response.headers["authorization"] || response.headers["Authorization"];
  const accessToken = authHeader?.split(" ")[1];
  if (!accessToken) throw new Error("Access token not received");

  const payload = jwtDecode(accessToken) as { id: string; role: string };
  useStore.getState().setToken(accessToken);
  useStore.getState().setId(Number(payload.id));
  useStore.getState().setRole(payload.role);
  useStore.getState().setEmail(data.email);

  const refreshTokenId =
    response.headers["refresh-token-id"] ||
    response.headers["Refresh-Token-ID"];
  if (refreshTokenId) useStore.getState().setRefreshTokenId(refreshTokenId);
};

// Custom hook for login
export const useLogin = (
  setErrorMessage: React.Dispatch<React.SetStateAction<string | null>>,
) => {
  const router = useRouter();
  const role = useStore((state) => state.role);

  return useMutation({
    mutationFn: loginUser, // The function to call for the mutation
    onSuccess: () => {
      // console.log("Login successful, refresh token ID stored");
      // const { role } = useStore.getState(); // Get the role from Zustand store
      // const role = localStorage.getItem("role") as string; // not null
      router.push(redirectUser(role)); // Redirect based on user role
    },
    onError: (error: Error) => {
      console.error("Login failed:", error.message);
      setErrorMessage("Incorrect Credentials, Please Try again ..."); // Set the error message
    },
  });
};
