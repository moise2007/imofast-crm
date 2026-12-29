export type UserRole = "agent" | "manager" | "admin" | "super_admin";
export interface User {
  accessCodeConfigured?: boolean;
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status: "pending" | "active" | "inactive" | "suspended";
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}
export type SessionUser = Pick<
  User,
  "id" | "email" | "firstName" | "lastName" | "role"
>;
export type AccessMode = "login" | "register" | "verify" | "pending";
export interface LoginInput {
  email: string;
  password: string;
  superAdminCode?: string;
}
export interface RegisterInput extends LoginInput {
  profileName: string;
}
export interface ConfirmRegistrationInput {
  registrationId: string;
  emailCode: string;
  adminCode: string;
}
export interface LoginResponse {
  refreshToken: string;
  accessToken: string;
  user: User;
}
export interface RegisterResponse {
  accessToken?:string; refreshToken?:string; user?:User;
  status: string;
  registrationId?: string;
}
export interface ConfirmRegistrationResponse {
  accessToken:string; refreshToken:string; user:User;
  status: string;
  receiptId: string;
}
export interface VerifyAccessCodeResponse {
  valid: boolean;
}
