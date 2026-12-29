export interface CreateUserInput {
  idPublic: string;
  name: string;
  email: string;
  codeAccess: string;
  isApproved?: boolean;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: number | string;
  idPublic: string;
  name: string;
  email: string;
  isApproved: boolean;
  codeAccess: string;
  permissions?: string[];
  role: string;
  createdAt: string;
  updatedAt: string;
}