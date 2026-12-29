import { Injectable } from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { ApiResponse } from '../../shared/interfaces/index.js';

interface AppSettings {
  appName: string;
  companyName: string;
  address: string;
  phone: string;
  email: string;
  logo: string;
  currency: string;
  language: string;
  timezone: string;
}

interface SecuritySettings {
  sessionTimeout: number;
  maxLoginAttempts: number;
  lockoutDuration: number;
  passwordMinLength: number;
  requireSpecialChars: boolean;
  requireNumbers: boolean;
  requireUppercase: boolean;
}

interface BackupSettings {
  autoBackup: boolean;
  backupFrequency: 'daily' | 'weekly' | 'monthly';
  backupTime: string;
  maxBackups: number;
  backupPath: string;
}

@Injectable()
export class SettingsService {
  private readonly SETTINGS_FILE = 'settings.json';
  private readonly SECURITY_FILE = 'security.json';
  private readonly BACKUP_FILE = 'backup.json';

  constructor(private readonly storage: StorageService) {}

  private getDefaultAppSettings(): AppSettings {
    return {
      appName: 'ImoFast CRM',
      companyName: 'ImoFast',
      address: '',
      phone: '',
      email: '',
      logo: '',
      currency: 'MAD',
      language: 'fr',
      timezone: 'Africa/Casablanca',
    };
  }

  private getDefaultSecuritySettings(): SecuritySettings {
    return {
      sessionTimeout: 24,
      maxLoginAttempts: 5,
      lockoutDuration: 15,
      passwordMinLength: 6,
      requireSpecialChars: false,
      requireNumbers: true,
      requireUppercase: false,
    };
  }

  private getDefaultBackupSettings(): BackupSettings {
    return {
      autoBackup: true,
      backupFrequency: 'daily',
      backupTime: '02:00',
      maxBackups: 30,
      backupPath: 'storage/backups',
    };
  }

  private validateAppSettings(data: unknown): data is AppSettings {
    return typeof data === 'object' && data !== null && 'appName' in data;
  }

  private validateSecuritySettings(data: unknown): data is SecuritySettings {
    return typeof data === 'object' && data !== null && 'sessionTimeout' in data;
  }

  private validateBackupSettings(data: unknown): data is BackupSettings {
    return typeof data === 'object' && data !== null && 'autoBackup' in data;
  }

  async getAppSettings(): Promise<ApiResponse<AppSettings>> {
    const settings = await this.storage.read<AppSettings>({
      filename: this.SETTINGS_FILE,
      migrate: (data) => (data ?? this.getDefaultAppSettings()) as AppSettings,
      defaultData: this.getDefaultAppSettings(),
      validate: this.validateAppSettings,
    });
    return { success: true, message: 'Paramètres récupérés', data: settings };
  }

  async updateAppSettings(settings: Partial<AppSettings>): Promise<ApiResponse<AppSettings>> {
    return this.storage.transaction(() => this.updateAppSettingsInTransaction(settings));
  }

  private async updateAppSettingsInTransaction(settings: Partial<AppSettings>): Promise<ApiResponse<AppSettings>> {
    const current = await this.getAppSettings();
    const defaultSettings = this.getDefaultAppSettings();
    const updated = { ...defaultSettings, ...current.data, ...settings } as AppSettings;
    await this.storage.write(
      { filename: this.SETTINGS_FILE, defaultData: this.getDefaultAppSettings(), validate: this.validateAppSettings },
      updated,
    );
    return { success: true, message: 'Paramètres mis à jour', data: updated };
  }

  async getSecuritySettings(): Promise<ApiResponse<SecuritySettings>> {
    const settings = await this.storage.read<SecuritySettings>({
      filename: this.SECURITY_FILE,
      migrate: (data) => (data ?? this.getDefaultSecuritySettings()) as SecuritySettings,
      defaultData: this.getDefaultSecuritySettings(),
      validate: this.validateSecuritySettings,
    });
    return { success: true, message: 'Paramètres de sécurité récupérés', data: settings };
  }

  async updateSecuritySettings(settings: Partial<SecuritySettings>): Promise<ApiResponse<SecuritySettings>> {
    return this.storage.transaction(() => this.updateSecuritySettingsInTransaction(settings));
  }

  private async updateSecuritySettingsInTransaction(settings: Partial<SecuritySettings>): Promise<ApiResponse<SecuritySettings>> {
    const current = await this.getSecuritySettings();
    const defaultSettings = this.getDefaultSecuritySettings();
    const updated = { ...defaultSettings, ...current.data, ...settings } as SecuritySettings;
    await this.storage.write(
      { filename: this.SECURITY_FILE, defaultData: this.getDefaultSecuritySettings(), validate: this.validateSecuritySettings },
      updated,
    );
    return { success: true, message: 'Paramètres de sécurité mis à jour', data: updated };
  }

  async getBackupSettings(): Promise<ApiResponse<BackupSettings>> {
    const settings = await this.storage.read<BackupSettings>({
      filename: this.BACKUP_FILE,
      migrate: (data) => (data ?? this.getDefaultBackupSettings()) as BackupSettings,
      defaultData: this.getDefaultBackupSettings(),
      validate: this.validateBackupSettings,
    });
    return { success: true, message: 'Paramètres de sauvegarde récupérés', data: settings };
  }

  async updateBackupSettings(settings: Partial<BackupSettings>): Promise<ApiResponse<BackupSettings>> {
    return this.storage.transaction(() => this.updateBackupSettingsInTransaction(settings));
  }

  private async updateBackupSettingsInTransaction(settings: Partial<BackupSettings>): Promise<ApiResponse<BackupSettings>> {
    const current = await this.getBackupSettings();
    const defaultSettings = this.getDefaultBackupSettings();
    const updated = { ...defaultSettings, ...current.data, ...settings } as BackupSettings;
    await this.storage.write(
      { filename: this.BACKUP_FILE, defaultData: this.getDefaultBackupSettings(), validate: this.validateBackupSettings },
      updated,
    );
    return { success: true, message: 'Paramètres de sauvegarde mis à jour', data: updated };
  }

  async getAllSettings(): Promise<ApiResponse<{ app: AppSettings; security: SecuritySettings; backup: BackupSettings }>> {
    const [app, security, backup] = await Promise.all([
      this.getAppSettings(),
      this.getSecuritySettings(),
      this.getBackupSettings(),
    ]);
    return {
      success: true,
      message: 'Tous les paramètres récupérés',
      data: { app: app.data!, security: security.data!, backup: backup.data! },
    };
  }
}