export type UserRole = "user" | "admin" | "super_admin";

export interface User {
  id: number;
  idPublic: string;

  codeAccess: string;
  name: string;

  isApproved: boolean;
  email: string;
  role: UserRole;

  createdAt: string;
  updatedAt: string;
}

export interface CreateUserInput {
  idPublic: string;
  codeAccess: string;
  name: string;
  email: string;
  role?: UserRole;
  isApproved?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type UpdateUserInput = Partial<
  Omit<CreateUserInput, "idPublic" | "codeAccess">
>;