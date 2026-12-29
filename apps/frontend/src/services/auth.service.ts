import { apiFetch } from "../hooks/useFetchStore";
import { desktopFlow } from "./desktop-client.service";
import { accessRepository } from "../repositories/auth.repository";
import type { User as ServerUser } from "../repositories/types/access.types";
import { useUserStore } from "../store/user.store";
import { useSession } from "../store/auth.store";
import type { User } from "../types/user.types";

export interface LoginInput {
  email: string;
  password: string;
  superAdmin: boolean;
  superAdminCode?: string;
}
export interface RegisterInput extends LoginInput {
  profileName: string;
}
export interface ConfirmInput {
  registrationId: string;
  emailCode: string;
  adminCode: string;
}
export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: User;
}
export interface RegisterResult {
  message: string;
  status: string;
  registrationId?: string;
}
export interface ConfirmResult {
  message: string;
}
export interface ApprovalResult {
  authenticated: boolean;
  approved: boolean;
  message: string;
}

export function applyDesktopSession(
  session: import("../electron").DesktopSession,
) {
  if (session.authenticated && session.user) {
    const user = toUser(session.user);
    useSession.getState().set("desktop-session", "", user);
    useSession.getState().updateLock(session.unlocked, session.pinMode);
    useUserStore.getState().setCurrentUser(user);
  } else {
    useSession.getState().clear();
    useUserStore.getState().clearCurrentUser();
  }
  useSession.getState().markReady();
}
let boot: Promise<import("../electron").DesktopSession> | undefined;
export async function restoreDesktopSession() {
  if (!window.desktop?.client) {
    useSession.getState().markReady();
    return;
  }
  boot ??= desktopFlow.bootstrap();
  const session = await boot;
  if (!useSession.getState().ready) applyDesktopSession(session);
  return session;
}
const RECEIPT_KEY = "imofast.approvalReceipt";
export function hasPendingRegistration(): boolean {
  return Boolean(sessionStorage.getItem(RECEIPT_KEY));
}
function toUser(user: ServerUser): User {
  return {
    id: user.id,
    idPublic: user.id,
    name: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    isApproved: user.status === "active",
    codeAccess: "",
    role: user.role,
    permissions: user.permissions,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
export const accessService = {
  async login(input: LoginInput): Promise<AuthResult> {
    if (window.desktop?.client) {
      const session = await desktopFlow.login({
        email: input.email.trim().toLowerCase(),
        password: input.password,
        ...(input.superAdmin ? { superAdminCode: input.superAdminCode } : {}),
      });
      applyDesktopSession(session);
      if (!session.user) throw new Error("Profil absent");
      return {
        accessToken: "desktop-session",
        refreshToken: "",
        user: toUser(session.user),
      };
    }
    const result = await accessRepository.login({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      ...(input.superAdmin ? { superAdminCode: input.superAdminCode } : {}),
    });
    useSession
      .getState()
      .updateLock(
        false,
        result.data.user.accessCodeConfigured ? "verify" : "setup",
      );
    sessionStorage.removeItem(RECEIPT_KEY);
    return {
      accessToken: result.data.accessToken,
      refreshToken: result.data.refreshToken,
      user: toUser(result.data.user),
    };
  },
  async register(input: RegisterInput): Promise<RegisterResult> {
    if (window.desktop?.client) {
      const result = await desktopFlow.register({
        email: input.email.trim().toLowerCase(),
        profileName: input.profileName.trim(),
        password: input.password,
        ...(input.superAdmin ? { superAdminCode: input.superAdminCode } : {}),
      });
      if (result.session) applyDesktopSession(result.session);
      return { ...result.data, message: result.message };
    }
    const result = await accessRepository.register({
      email: input.email.trim().toLowerCase(),
      profileName: input.profileName.trim(),
      password: input.password,
      ...(input.superAdmin ? { superAdminCode: input.superAdminCode } : {}),
    });
    if (
      result.data.accessToken &&
      result.data.refreshToken &&
      result.data.user
    ) {
      const user = toUser(result.data.user);
      useSession
        .getState()
        .set(result.data.accessToken, result.data.refreshToken, user);
      useSession
        .getState()
        .updateLock(
          false,
          result.data.user.accessCodeConfigured ? "verify" : "setup",
        );
      useUserStore.getState().setCurrentUser(user);
    }
    return { ...result.data, message: result.message };
  },
  async resend(registrationId: string): Promise<string> {
    const result = await accessRepository.resend(registrationId);
    return result.message;
  },
  async confirm(input: ConfirmInput): Promise<ConfirmResult> {
    if (window.desktop?.client) {
      const result = await desktopFlow.confirm(input);
      applyDesktopSession(result.session);
      sessionStorage.setItem(RECEIPT_KEY, "desktop");
      return { message: result.message };
    }
    const result = await accessRepository.confirm(input);
    sessionStorage.setItem(RECEIPT_KEY, result.data.receiptId);
    useSession
      .getState()
      .set(
        result.data.accessToken,
        result.data.refreshToken,
        toUser(result.data.user),
      );
    useUserStore.getState().setCurrentUser(toUser(result.data.user));
    return { message: result.message };
  },
  async checkApproval(): Promise<ApprovalResult> {
    if (window.desktop?.client) {
      const session = await desktopFlow.approval();
      applyDesktopSession(session);
      return {
        authenticated: session.authenticated,
        approved: !session.pending,
        message: session.pending
          ? "Votre compte attend une validation."
          : "Votre compte est approuvé.",
      };
    }
    const receiptId = sessionStorage.getItem(RECEIPT_KEY);
    if (!receiptId)
      return {
        authenticated: false,
        approved: false,
        message: "Connectez-vous pour consulter votre compte.",
      };
    const result = await accessRepository.status(receiptId);
    if (result.data.status === "active" && useSession.getState().refreshToken) {
      const pair = await apiFetch<import("../electron").DesktopTokenPair>({
        path: "auth/refresh",
        method: "POST",
        authenticated: false,
        body: { refreshToken: useSession.getState().refreshToken },
      });
      useSession
        .getState()
        .set(
          pair.data.accessToken,
          pair.data.refreshToken,
          toUser(pair.data.user),
        );
      useSession
        .getState()
        .updateLock(
          false,
          pair.data.user.accessCodeConfigured ? "verify" : "setup",
        );
      useUserStore.getState().setCurrentUser(toUser(pair.data.user));
    }
    return {
      authenticated: true,
      approved: result.data.status === "active",
      message: result.message,
    };
  },
  async me(): Promise<User> {
    if (window.desktop?.client) {
      const session = await window.desktop.client.info();
      if (!session.user) throw new Error("Session absente");
      return toUser(session.user);
    }
    const result = await accessRepository.me();
    return toUser(result.data);
  },
  async logout(): Promise<void> {
    try {
      if (window.desktop?.client) await desktopFlow.logout();
      else await accessRepository.logout();
      boot = undefined;
    } finally {
      useSession.getState().clear();
      useUserStore.getState().clearCurrentUser();
    }
  },
};
