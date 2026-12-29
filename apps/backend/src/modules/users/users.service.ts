import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { CreateUserDto, UpdateUserDto } from '../../shared/dtos/index.js';
import {
  User,
  UserRole,
  UserStatus,
  ApiResponse,
  PaginationMeta,
} from '../../shared/interfaces/index.js';
import {
  generateId,
  hashPassword,
  hashAccessCode,
  nowISO,
  paginate,
  sortBy,
  filterBy,
  searchInFields,
  sanitizeUser,
} from '../../shared/utils/index.js';

@Injectable()
export class UsersService {
  private serial<T>(action: () => Promise<T>): Promise<T> {
    return this.storage.transaction(action);
  }

  private readonly FILENAME = 'users.json';

  constructor(private readonly storage: StorageService) {}

  private getDefaultUsers(): User[] {
    return [];
  }

  private validateUser(data: unknown): data is User[] {
    return Array.isArray(data);
  }

  async configureAccessCode(userId:string,accessCodeHash:string) {
    return this.storage.transaction(async()=>{
      const user=await this.findById(userId);
      if(!user||user.status!=='active')throw new NotFoundException('Compte actif introuvable');
      if(user.accessCodeConfigured)throw new ConflictException('Un code existe déjà. Saisissez votre code personnel.');
      return this.update(userId,{accessCodeHash,accessCodeConfigured:true});
    });
  }
  async findAll(): Promise<User[]> {
    return this.storage.read<User[]>({
      filename: this.FILENAME,
      defaultData: this.getDefaultUsers(),
      validate: this.validateUser,
    });
  }

  async findById(id: string): Promise<User | null> {
    const users = await this.findAll();
    return users.find((u) => u.id === id) || null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const users = await this.findAll();
    return users.find((u) => u.username === username) || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const users = await this.findAll();
    return (
      users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ||
      null
    );
  }

  async findWithPagination(
    page: number = 1,
    limit: number = 20,
    search?: string,
    role?: UserRole,
    status?: UserStatus,
    sortByField: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
  ): Promise<{ data: User[]; meta: PaginationMeta }> {
    let users = await this.findAll();

    if (search) {
      users = searchInFields(users, search, [
        'firstName',
        'lastName',
        'email',
        'username',
        'phone',
      ]);
    }

    if (role) {
      users = users.filter((u) => u.role === role);
    }

    if (status) {
      users = users.filter((u) => u.status === status);
    }

    users = sortBy(users, sortByField, sortOrder);

    return paginate(users, page, limit);
  }

  async create(createUserDto: CreateUserDto): Promise<ApiResponse<User>> {
    return this.serial(() => this.createUnlocked(createUserDto));
  }

  private async createUnlocked(
    createUserDto: CreateUserDto,
  ): Promise<ApiResponse<User>> {
    createUserDto = {
      ...createUserDto,
      email: createUserDto.email.trim().toLowerCase(),
    };
    const users = await this.findAll();

    const existingUsername = users.find(
      (u) => u.username === createUserDto.username,
    );
    if (existingUsername) {
      throw new ConflictException("Ce nom d'utilisateur existe déjà");
    }

    const existingEmail = users.find(
      (u) => u.email.toLowerCase() === createUserDto.email,
    );
    if (existingEmail) {
      throw new ConflictException('Cet email existe déjà');
    }

    const passwordHash = await hashPassword(createUserDto.password);
    const accessCodeHash = await hashAccessCode(createUserDto.accessCode);

    const newUser: User = {
      id: generateId(),
      firstName: createUserDto.firstName,
      lastName: createUserDto.lastName,
      email: createUserDto.email,
      phone: createUserDto.phone,
      username: createUserDto.username,
      passwordHash,
      accessCodeHash,
      accessCodeConfigured: /^\d{6}$/.test(createUserDto.accessCode),
      role: createUserDto.role,
      permissions: createUserDto.permissions || [],
      status: createUserDto.status || UserStatus.ACTIVE,
      lastLoginAt: null,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };

    users.push(newUser);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultUsers(),
        validate: this.validateUser,
      },
      users,
    );

    return {
      success: true,
      message: 'Utilisateur créé avec succès',
      data: sanitizeUser(newUser) as User,
    };
  }

  /** Internal entry point: verified password hashes never come from public DTOs. */
  async createRegistered(
    profileName: string,
    email: string,
    passwordHash: string,
  ): Promise<ApiResponse<User>> {
    return this.serial(async () => {
      const result = await this.create({
        firstName: profileName,
        lastName: '',
        username: email,
        email,
        phone: '',
        password: generateId(),
        accessCode: generateId(),
        role: UserRole.AGENT,
        status: UserStatus.PENDING,
      });
      await this.update(result.data!.id, { passwordHash });
      return result;
    });
  }

  async update(
    id: string,
    updateUserDto: Partial<UpdateUserDto> & {
      passwordHash?: string;
      lastLoginAt?: string;
      sessionVersion?: number; accessCodeHash?: string; accessCodeConfigured?: boolean;
    },
  ): Promise<ApiResponse<User>> {
    return this.serial(() => this.updateUnlocked(id, updateUserDto));
  }

  private async updateUnlocked(
    id: string,
    updateUserDto: Partial<UpdateUserDto> & {
      passwordHash?: string;
      lastLoginAt?: string;
      sessionVersion?: number; accessCodeHash?: string; accessCodeConfigured?: boolean;
    },
  ): Promise<ApiResponse<User>> {
    const users = await this.findAll();
    const index = users.findIndex((u) => u.id === id);

    if (index === -1) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    if (
      updateUserDto.username &&
      updateUserDto.username !== users[index].username
    ) {
      const existing = users.find((u) => u.username === updateUserDto.username);
      if (existing) {
        throw new ConflictException("Ce nom d'utilisateur existe déjà");
      }
    }

    if (updateUserDto.email && updateUserDto.email !== users[index].email) {
      const existing = users.find(
        (u) =>
          u.email.toLowerCase() === updateUserDto.email?.trim().toLowerCase(),
      );
      if (existing) {
        throw new ConflictException('Cet email existe déjà');
      }
    }

    const updatedUser = {
      ...users[index],
      ...updateUserDto,
      updatedAt: nowISO(),
    };

    users[index] = updatedUser;
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultUsers(),
        validate: this.validateUser,
      },
      users,
    );

    return {
      success: true,
      message: 'Utilisateur mis à jour avec succès',
      data: sanitizeUser(updatedUser) as User,
    };
  }

  async delete(id: string): Promise<ApiResponse<null>> {
    return this.serial(() => this.deleteUnlocked(id));
  }

  private async deleteUnlocked(id: string): Promise<ApiResponse<null>> {
    const users = await this.findAll();
    const index = users.findIndex((u) => u.id === id);

    if (index === -1) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    users.splice(index, 1);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultUsers(),
        validate: this.validateUser,
      },
      users,
    );

    return {
      success: true,
      message: 'Utilisateur supprimé avec succès',
      data: null,
    };
  }

  async approvePending(
    id: string,
    status: UserStatus,
  ): Promise<ApiResponse<User>> {
    return this.serial(async () => {
      const user = await this.findById(id);
      if (
        !user ||
        user.status !== UserStatus.PENDING ||
        user.role !== UserRole.AGENT
      ) {
        throw new ForbiddenException(
          'Seuls les comptes vérifiés en attente peuvent être approuvés',
        );
      }
      return this.updateStatus(id, status);
    });
  }

  async updateStatus(
    id: string,
    status: UserStatus,
  ): Promise<ApiResponse<User>> {
    return this.update(id, { status });
  }

  async getStats(): Promise<
    ApiResponse<{
      total: number;
      byRole: Record<UserRole, number>;
      byStatus: Record<UserStatus, number>;
    }>
  > {
    const users = await this.findAll();

    const byRole = Object.values(UserRole).reduce(
      (acc, role) => ({
        ...acc,
        [role]: users.filter((u) => u.role === role).length,
      }),
      {} as Record<UserRole, number>,
    );

    const byStatus = Object.values(UserStatus).reduce(
      (acc, status) => ({
        ...acc,
        [status]: users.filter((u) => u.status === status).length,
      }),
      {} as Record<UserStatus, number>,
    );

    return {
      success: true,
      message: 'Statistiques récupérées',
      data: {
        total: users.length,
        byRole,
        byStatus,
      },
    };
  }
}
