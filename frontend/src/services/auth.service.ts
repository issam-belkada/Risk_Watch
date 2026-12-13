
import api from "../lib/axios";
import type {
  LoginCredentials,
  RegisterData,
  User,
} from "../types/auth.types";

export const authService = {
  async login(credentials: LoginCredentials): Promise<User> {
    const formData = new URLSearchParams();

    formData.append("username", credentials.username);
    formData.append("password", credentials.password);

    const response = await api.post<User>(
      "/auth/login",
      formData,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    return response.data;
  },

  async register(data: RegisterData): Promise<User> {
    const response = await api.post<User>("/auth/register", data);

    return response.data;
  },

  async me(): Promise<User> {
    const response = await api.get<User>("/auth/me");

    return response.data;
  },

  async logout(): Promise<void> {
    await api.post("/auth/logout");
  },
};
