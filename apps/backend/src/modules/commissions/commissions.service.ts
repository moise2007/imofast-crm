import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { CreateCommissionDto, UpdateCommissionDto, AddCommissionPaymentDto, CommissionFiltersDto } from '../../shared/dtos/index.js';
import { Commission, CommissionStatus, ApiResponse, PaginationMeta, CommissionPayment } from '../../shared/interfaces/index.js';
import { generateId, nowISO, paginate, sortBy, calculateCommissionAmount, searchInFields } from '../../shared/utils/index.js';

@Injectable()
export class CommissionsService {
  private readonly FILENAME = 'commissions.json';

  constructor(private readonly storage: StorageService) {}

  private getDefaultCommissions(): Commission[] {
    return [];
  }

  private validateCommission(data: unknown): data is Commission[] {
    return Array.isArray(data);
  }

  async findAll(): Promise<Commission[]> {
    return this.storage.read<Commission[]>({
      filename: this.FILENAME,
      defaultData: this.getDefaultCommissions(),
      validate: this.validateCommission,
    });
  }

  async findById(id: string): Promise<Commission | null> {
    const commissions = await this.findAll();
    return commissions.find((c) => c.id === id) || null;
  }

  async findWithFilters(filters: CommissionFiltersDto): Promise<{ data: Commission[]; meta: PaginationMeta }> {
    let commissions = await this.findAll();

    if (filters.search) {
      commissions = searchInFields(commissions, filters.search, ['prospectId', 'propertyId']);
    }

    if (filters.prospectId) {
      commissions = commissions.filter((c) => c.prospectId === filters.prospectId);
    }

    if (filters.propertyId) {
      commissions = commissions.filter((c) => c.propertyId === filters.propertyId);
    }

    if (filters.status) {
      commissions = commissions.filter((c) => c.status === filters.status);
    }

    if (filters.responsibleUserId) {
      commissions = commissions.filter((c) => c.responsibleUserId === filters.responsibleUserId);
    }

    if (filters.dateFrom) {
      commissions = commissions.filter((c) => c.expectedDate >= filters.dateFrom!);
    }

    if (filters.dateTo) {
      commissions = commissions.filter((c) => c.expectedDate <= filters.dateTo!);
    }

    commissions = sortBy(commissions, filters.sortBy || 'createdAt', filters.sortOrder || 'desc');

    return paginate(commissions, filters.page || 1, filters.limit || 20);
  }

  async create(createCommissionDto: CreateCommissionDto): Promise<ApiResponse<Commission>> {
    return this.storage.transaction(() => this.createInTransaction(createCommissionDto));
  }

  private async createInTransaction(createCommissionDto: CreateCommissionDto): Promise<ApiResponse<Commission>> {
    const commissions = await this.findAll();

    const remainingAmount = createCommissionDto.amount;

    const newCommission: Commission = {
      id: generateId(),
      prospectId: createCommissionDto.prospectId,
      propertyId: createCommissionDto.propertyId,
      amount: createCommissionDto.amount,
      percentage: createCommissionDto.percentage,
      expectedDate: createCommissionDto.expectedDate,
      paidDate: null,
      status: CommissionStatus.PENDING,
      paidAmount: 0,
      remainingAmount,
      paymentHistory: [],
      responsibleUserId: createCommissionDto.responsibleUserId,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };

    commissions.push(newCommission);
    await this.storage.write(
      { filename: this.FILENAME, defaultData: this.getDefaultCommissions(), validate: this.validateCommission },
      commissions,
    );

    return {
      success: true,
      message: 'Commission créée avec succès',
      data: newCommission,
    };
  }

  async update(id: string, updateCommissionDto: UpdateCommissionDto): Promise<ApiResponse<Commission>> {
    return this.storage.transaction(() => this.updateInTransaction(id, updateCommissionDto));
  }

  private async updateInTransaction(id: string, updateCommissionDto: UpdateCommissionDto): Promise<ApiResponse<Commission>> {
    const commissions = await this.findAll();
    const index = commissions.findIndex((c) => c.id === id);

    if (index === -1) {
      throw new NotFoundException('Commission non trouvée');
    }

    const updatedCommission = {
      ...commissions[index],
      ...updateCommissionDto,
      remainingAmount: commissions[index].amount - (updateCommissionDto.paidAmount ?? commissions[index].paidAmount),
      updatedAt: nowISO(),
    };

    if (updatedCommission.paidAmount >= updatedCommission.amount) {
      updatedCommission.status = CommissionStatus.PAID;
      updatedCommission.paidDate = nowISO().split('T')[0];
      updatedCommission.remainingAmount = 0;
    } else if (updatedCommission.paidAmount > 0) {
      updatedCommission.status = CommissionStatus.PARTIAL;
    }

    commissions[index] = updatedCommission;
    await this.storage.write(
      { filename: this.FILENAME, defaultData: this.getDefaultCommissions(), validate: this.validateCommission },
      commissions,
    );

    return {
      success: true,
      message: 'Commission mise à jour avec succès',
      data: updatedCommission,
    };
  }

  async addPayment(id: string, addPaymentDto: AddCommissionPaymentDto): Promise<ApiResponse<Commission>> {
    return this.storage.transaction(() => this.addPaymentInTransaction(id, addPaymentDto));
  }

  private async addPaymentInTransaction(id: string, addPaymentDto: AddCommissionPaymentDto): Promise<ApiResponse<Commission>> {
    const commissions = await this.findAll();
    const index = commissions.findIndex((c) => c.id === id);

    if (index === -1) {
      throw new NotFoundException('Commission non trouvée');
    }

    const commission = commissions[index];
    const newPaidAmount = commission.paidAmount + addPaymentDto.amount;
    const newRemainingAmount = commission.amount - newPaidAmount;

    const payment: CommissionPayment = {
      id: generateId(),
      date: addPaymentDto.date,
      amount: addPaymentDto.amount,
      method: addPaymentDto.method,
      reference: addPaymentDto.reference || null,
      notes: addPaymentDto.notes || null,
    };

    let newStatus = commission.status;
    let newPaidDate = commission.paidDate;

    if (newPaidAmount >= commission.amount) {
      newStatus = CommissionStatus.PAID;
      newPaidDate = addPaymentDto.date;
    } else if (newPaidAmount > 0) {
      newStatus = CommissionStatus.PARTIAL;
    }

    const updatedCommission = {
      ...commission,
      paidAmount: newPaidAmount,
      remainingAmount: Math.max(0, newRemainingAmount),
      status: newStatus,
      paidDate: newPaidDate,
      paymentHistory: [...commission.paymentHistory, payment],
      updatedAt: nowISO(),
    };

    commissions[index] = updatedCommission;
    await this.storage.write(
      { filename: this.FILENAME, defaultData: this.getDefaultCommissions(), validate: this.validateCommission },
      commissions,
    );

    return {
      success: true,
      message: 'Paiement ajouté avec succès',
      data: updatedCommission,
    };
  }

  async delete(id: string): Promise<ApiResponse<null>> {
    return this.storage.transaction(() => this.deleteInTransaction(id));
  }

  private async deleteInTransaction(id: string): Promise<ApiResponse<null>> {
    const commissions = await this.findAll();
    const index = commissions.findIndex((c) => c.id === id);

    if (index === -1) {
      throw new NotFoundException('Commission non trouvée');
    }

    commissions.splice(index, 1);
    await this.storage.write(
      { filename: this.FILENAME, defaultData: this.getDefaultCommissions(), validate: this.validateCommission },
      commissions,
    );

    return {
      success: true,
      message: 'Commission supprimée avec succès',
      data: null,
    };
  }

  async getStats(): Promise<ApiResponse<{ total: number; pending: number; paid: number; partial: number; totalAmount: number; paidAmount: number }>> {
    const commissions = await this.findAll();

    const total = commissions.length;
    const pending = commissions.filter((c) => c.status === CommissionStatus.PENDING).length;
    const paid = commissions.filter((c) => c.status === CommissionStatus.PAID).length;
    const partial = commissions.filter((c) => c.status === CommissionStatus.PARTIAL).length;
    const totalAmount = commissions.reduce((sum, c) => sum + c.amount, 0);
    const paidAmount = commissions.reduce((sum, c) => sum + c.paidAmount, 0);

    return {
      success: true,
      message: 'Statistiques récupérées',
      data: { total, pending, paid, partial, totalAmount, paidAmount },
    };
  }
}