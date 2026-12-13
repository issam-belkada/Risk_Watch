
export type UserRole = "lecteur" | "analyste" | "admin";

export interface User {
  id: number;
  email: string;
  nom: string;
  role: UserRole;
  organisation_id: number;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  nom_organisation: string;
  email: string;
  nom: string;
  mot_de_passe: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<User>;
  logout: () => void;
}
