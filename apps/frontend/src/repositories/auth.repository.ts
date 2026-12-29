import { apiFetch } from "../hooks/useFetchStore";
import type {
  LoginInput,
  LoginResponse,
  RegisterInput,
  RegisterResponse,
  ConfirmRegistrationInput,
  ConfirmRegistrationResponse,
  VerifyAccessCodeResponse,
} from "./types/access.types";

export const accessRepository = {
  me: () => apiFetch<import("./types/access.types").User>({ path: "auth/me" }),
  logout: () => apiFetch({ path: "auth/logout", method: "POST" }),
  resend: (registrationId: string) =>
    apiFetch({
      path: "auth/resend-codes",
      method: "POST",
      authenticated: false,
      body: { registrationId },
    }),
  status: (receiptId: string) =>
    apiFetch<{ status: string }>({
      path: "auth/approval-status",
      method: "POST",
      authenticated: false,
      body: { receiptId },
    }),
  login: (input: LoginInput) =>
    apiFetch<LoginResponse>({
      path: "auth/login",
      method: "POST",
      body: {
        username: input.email,
        password: input.password,
        ...(input.superAdminCode
          ? { superAdminCode: input.superAdminCode }
          : {}),
      },
      authenticated: false,
    }),

  register: (input: RegisterInput) =>
    apiFetch<RegisterResponse>({
      path: "auth/register",
      method: "POST",
      body: input,
      authenticated: false,
    }),

  confirm: (input: ConfirmRegistrationInput) =>
    apiFetch<ConfirmRegistrationResponse>({
      path: "auth/confirm",
      method: "POST",
      body: input,
      authenticated: false,
    }),

  verifyAccessCode: (code: string) =>
    apiFetch<VerifyAccessCodeResponse>({
      path: "auth/verify-access-code",
      method: "POST",
      body: { code },
      authenticated: true,
    }),
};
