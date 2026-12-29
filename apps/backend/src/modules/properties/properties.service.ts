import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { CreatePropertyDto, UpdatePropertyDto, PropertyFiltersDto } from '../../shared/dtos/index.js';
import { Property, PropertyType, PropertyStatus, ProspectType, ApiResponse, PaginationMeta, PropertyHistoryEntry, Currency } from '../../shared/interfaces/index.js';
import { generateId, nowISO, paginate, sortBy, searchInFields } from '../../shared/utils/index.js';

@Injectable()
export class PropertiesService {
  private readonly FILENAME = 'properties.json';

  constructor(private readonly storage: StorageService) {}

  private getDefaultProperties(): Property[] {
    return [];
  }

  private validateProperty(data: unknown): data is Property[] {
    return Array.isArray(data);
  }

  async findAll(): Promise<Property[]> {
    return this.storage.read<Property[]>({
      filename: this.FILENAME,
      defaultData: this.getDefaultProperties(),
      validate: this.validateProperty,
    });
  }

  async findById(id: string): Promise<Property | null> {
    const properties = await this.findAll();
    return properties.find((p) => p.id === id) || null;
  }

  async findByOwner(ownerId: string, ownerType: ProspectType): Promise<Property[]> {
    const properties = await this.findAll();
    return properties.filter((p) => p.ownerId === ownerId && p.ownerType === ownerType);
  }

  async findWithFilters(filters: PropertyFiltersDto): Promise<{ data: Property[]; meta: PaginationMeta }> {
    let properties = await this.findAll();

    if (filters.search) {
      properties = searchInFields(properties, filters.search, ['description', 'city', 'neighborhood', 'address']);
    }

    if (filters.type) {
      properties = properties.filter((p) => p.type === filters.type);
    }

    if (filters.status) {
      properties = properties.filter((p) => p.status === filters.status);
    }

    if (filters.ownerId) {
      properties = properties.filter((p) => p.ownerId === filters.ownerId);
    }

    if (filters.city) {
      properties = properties.filter((p) => p.city === filters.city);
    }

    if (filters.minPrice !== undefined) {
      properties = properties.filter((p) => p.price >= filters.minPrice!);
    }

    if (filters.maxPrice !== undefined) {
      properties = properties.filter((p) => p.price <= filters.maxPrice!);
    }

    properties = sortBy(properties, filters.sortBy || 'createdAt', filters.sortOrder || 'desc');

    return paginate(properties, filters.page || 1, filters.limit || 20);
  }

  private addHistoryEntry(
    property: Property,
    userId: string,
    userName: string,
    action: string,
    oldValue?: unknown,
    newValue?: unknown,
    details?: string
  ): PropertyHistoryEntry {
    return {
      id: generateId(),
      date: nowISO(),
      userId,
      userName,
      action,
      oldValue,
      newValue,
      details,
    };
  }

  async create(createPropertyDto: CreatePropertyDto, userId: string, userName: string): Promise<ApiResponse<Property>> {
    return this.storage.transaction(() => this.createInTransaction(createPropertyDto, userId, userName));
  }

  private async createInTransaction(createPropertyDto: CreatePropertyDto, userId: string, userName: string): Promise<ApiResponse<Property>> {
    const properties = await this.findAll();

    const newProperty: Property = {
      id: generateId(),
      ownerId: createPropertyDto.ownerId,
      ownerType: createPropertyDto.ownerType,
      type: createPropertyDto.type,
      description: createPropertyDto.description,
      city: createPropertyDto.city,
      neighborhood: createPropertyDto.neighborhood,
      address: createPropertyDto.address,
      price: createPropertyDto.price,
      currency: createPropertyDto.currency || Currency.MAD,
      bedrooms: createPropertyDto.bedrooms || 0,
      bathrooms: createPropertyDto.bathrooms || 0,
      surfaceArea: createPropertyDto.surfaceArea || 0,
      status: createPropertyDto.status || PropertyStatus.DRAFT,
      photos: createPropertyDto.photos || [],
      history: [
        this.addHistoryEntry(
          {} as Property,
          userId,
          userName,
          'CREATED',
          undefined,
          undefined,
          `Bien créé: ${createPropertyDto.type} à ${createPropertyDto.city}`
        ),
      ],
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };

    properties.push(newProperty);
    await this.storage.write(
      { filename: this.FILENAME, defaultData: this.getDefaultProperties(), validate: this.validateProperty },
      properties,
    );

    return {
      success: true,
      message: 'Bien créé avec succès',
      data: newProperty,
    };
  }

  async update(id: string, updatePropertyDto: UpdatePropertyDto, userId: string, userName: string): Promise<ApiResponse<Property>> {
    return this.storage.transaction(() => this.updateInTransaction(id, updatePropertyDto, userId, userName));
  }

  private async updateInTransaction(id: string, updatePropertyDto: UpdatePropertyDto, userId: string, userName: string): Promise<ApiResponse<Property>> {
    const properties = await this.findAll();
    const index = properties.findIndex((p) => p.id === id);

    if (index === -1) {
      throw new NotFoundException('Bien non trouvé');
    }

    const oldProperty = { ...properties[index] };
    const historyEntry = this.addHistoryEntry(
      oldProperty,
      userId,
      userName,
      'UPDATED',
      oldProperty,
      updatePropertyDto,
      'Bien mis à jour'
    );

    const updatedProperty = {
      ...oldProperty,
      ...updatePropertyDto,
      history: [...oldProperty.history, historyEntry],
      updatedAt: nowISO(),
    };

    properties[index] = updatedProperty;
    await this.storage.write(
      { filename: this.FILENAME, defaultData: this.getDefaultProperties(), validate: this.validateProperty },
      properties,
    );

    return {
      success: true,
      message: 'Bien mis à jour avec succès',
      data: updatedProperty,
    };
  }

  async delete(id: string): Promise<ApiResponse<null>> {
    return this.storage.transaction(() => this.deleteInTransaction(id));
  }

  private async deleteInTransaction(id: string): Promise<ApiResponse<null>> {
    const properties = await this.findAll();
    const index = properties.findIndex((p) => p.id === id);

    if (index === -1) {
      throw new NotFoundException('Bien non trouvé');
    }

    properties.splice(index, 1);
    await this.storage.write(
      { filename: this.FILENAME, defaultData: this.getDefaultProperties(), validate: this.validateProperty },
      properties,
    );

    return {
      success: true,
      message: 'Bien supprimé avec succès',
      data: null,
    };
  }

  async getStats(): Promise<ApiResponse<{ total: number; byType: Record<PropertyType, number>; byStatus: Record<PropertyStatus, number> }>> {
    const properties = await this.findAll();

    const byType = Object.values(PropertyType).reduce(
      (acc, type) => ({ ...acc, [type]: properties.filter((p) => p.type === type).length }),
      {} as Record<PropertyType, number>,
    );

    const byStatus = Object.values(PropertyStatus).reduce(
      (acc, status) => ({ ...acc, [status]: properties.filter((p) => p.status === status).length }),
      {} as Record<PropertyStatus, number>,
    );

    return {
      success: true,
      message: 'Statistiques récupérées',
      data: { total: properties.length, byType, byStatus },
    };
  }
}