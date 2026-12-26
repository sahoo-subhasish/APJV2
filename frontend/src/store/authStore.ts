import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import { STORAGE_KEYS } from '../config/constants';
import type { Admin, Student, UserRole } from '../types/models';

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  role: UserRole;
}

type Listener = () => void;

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  role: UserRole | null;
  student: Student | null;
  admin: Admin | null;
  hydrated: boolean;
}

class AuthStore {
  private state: AuthState = {
    accessToken: null,
    refreshToken: null,
    role: null,
    student: null,
    admin: null,
    hydrated: false,
  };
  private listeners = new Set<Listener>();
  private onUnauthorizedCallback: (() => void) | null = null;

  setUnauthorizedHandler(handler: () => void): void {
    this.onUnauthorizedCallback = handler;
  }

  getState(): AuthState {
    return this.state;
  }

  getAccessToken(): string | null {
    return this.state.accessToken;
  }

  getRefreshToken(): string | null {
    return this.state.refreshToken;
  }

  getRole(): UserRole | null {
    return this.state.role;
  }

  getStudent(): Student | null {
    return this.state.student;
  }

  getAdmin(): Admin | null {
    return this.state.admin;
  }

  async hydrate(): Promise<StoredSession | null> {
    try {
      const credentials = await Keychain.getGenericPassword({
        service: STORAGE_KEYS.KEYCHAIN_SERVICE,
      });

      if (!credentials) {
        this.patch({ hydrated: true });
        return null;
      }

      const parsed = JSON.parse(credentials.password) as Partial<StoredSession>;
      if (
        typeof parsed.accessToken === 'string' &&
        typeof parsed.refreshToken === 'string' &&
        (parsed.role === 'student' || parsed.role === 'admin')
      ) {
        this.patch({
          accessToken: parsed.accessToken,
          refreshToken: parsed.refreshToken,
          role: parsed.role,
          hydrated: true,
        });
        return {
          accessToken: parsed.accessToken,
          refreshToken: parsed.refreshToken,
          role: parsed.role,
        };
      }
    } catch {
      // Corrupt or inaccessible keychain entry -> clear and require fresh login.
    }

    await this.clearSession({ triggerRedirect: false });
    this.patch({ hydrated: true });
    return null;
  }

  async setStudentSession(params: {
    accessToken: string;
    refreshToken: string;
    student: Student;
  }): Promise<void> {
    await this.persistTokens({
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      role: 'student',
    });
    this.patch({
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      role: 'student',
      student: params.student,
      admin: null,
      hydrated: true,
    });
  }

  async setAdminSession(params: {
    accessToken: string;
    refreshToken: string;
    admin: Admin;
  }): Promise<void> {
    await this.persistTokens({
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      role: 'admin',
    });
    this.patch({
      accessToken: params.accessToken,
      refreshToken: params.refreshToken,
      role: 'admin',
      admin: params.admin,
      student: null,
      hydrated: true,
    });
  }

  async updateTokens(accessToken: string, refreshToken: string): Promise<void> {
    const role = this.state.role;
    if (!role) return;
    await this.persistTokens({ accessToken, refreshToken, role });
    this.patch({ accessToken, refreshToken });
  }

  setStudent(student: Student): void {
    this.patch({ student });
  }

  setAdmin(admin: Admin): void {
    this.patch({ admin });
  }

  async clearSession(options?: { triggerRedirect?: boolean }): Promise<void> {
    try {
      await Keychain.resetGenericPassword({
        service: STORAGE_KEYS.KEYCHAIN_SERVICE,
      });
      await AsyncStorage.removeItem(STORAGE_KEYS.USER_ROLE);
    } catch {
      // Ignore cleanup failures.
    }

    this.patch({
      accessToken: null,
      refreshToken: null,
      role: null,
      student: null,
      admin: null,
      hydrated: true,
    });

    if (options?.triggerRedirect && this.onUnauthorizedCallback) {
      this.onUnauthorizedCallback();
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private async persistTokens(session: StoredSession): Promise<void> {
    await Keychain.setGenericPassword('apj_session', JSON.stringify(session), {
      service: STORAGE_KEYS.KEYCHAIN_SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    await AsyncStorage.setItem(STORAGE_KEYS.USER_ROLE, session.role);
  }

  private patch(partial: Partial<AuthState>): void {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((listener) => listener());
  }
}

export const authStore = new AuthStore();
