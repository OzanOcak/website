import axiosInstance from "@/utils/AxiosInterceptor";
import { useQuery } from "@tanstack/react-query";

const fetchAllUsers = async () => {
  const response = await axiosInstance.get("/editor");
  //console.log("All Users:", response.data.users);
  return response.data;
};

const useAllUsers = () => {
  return useQuery({
    queryKey: ["editor"],
    queryFn: () => fetchAllUsers(),
  });
};
export default useAllUsers;
