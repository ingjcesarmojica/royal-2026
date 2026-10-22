import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Req, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { BulkAssignDto } from './dto/bulk-assign.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuditService } from '../audit/audit.service';

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customers')
export class CustomersController {
  constructor(
    private customersService: CustomersService,
    private auditService: AuditService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new customer' })
  async create(@Body() dto: CreateCustomerDto, @Req() req: any) {
    if (req.user.role === 'vendedor' && !dto.ownerId) {
      dto.ownerId = req.user.id;
    }
    const customer = await this.customersService.create(dto);
    await this.auditService.log(req.user.id, 'create', 'customer', customer.id, undefined, {
      fullName: customer.fullName,
      email: customer.email,
    });
    return customer;
  }

  @Get()
  @ApiOperation({ summary: 'Get customers' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'statusId', required: false })
  @ApiQuery({ name: 'ownerId', required: false })
  async findAll(
    @Req() req: any,
    @Query('search') search?: string,
    @Query('statusId') statusId?: string,
    @Query('ownerId') ownerId?: string,
  ) {
    if (req.user.role === 'vendedor') {
      return this.customersService.findAll({ search, statusId, ownerId: req.user.id });
    }
    return this.customersService.findAll({ search, statusId, ownerId });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get customer statistics' })
  async getStats(@Req() req: any) {
    if (req.user.role === 'vendedor') {
      return this.customersService.getStats(req.user.id);
    }
    return this.customersService.getStats();
  }

  @Get('by-owner')
  @ApiOperation({ summary: 'Get customer count grouped by owner (admin only)' })
  async getByOwner() {
    return this.customersService.getStatsByOwner();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer by ID' })
  async findOne(@Param('id') id: string, @Req() req: any) {
    const customer = await this.customersService.findOne(id);
    if (req.user.role === 'vendedor' && customer.ownerId !== req.user.id) {
      throw new ForbiddenException('Access denied');
    }
    return customer;
  }

  @Put('bulk-assign')
  @ApiOperation({ summary: 'Bulk reassign customers from one owner to another' })
  async bulkAssign(@Body() dto: BulkAssignDto, @Req() req: any) {
    const result = await this.customersService.bulkReassign(dto.fromOwnerId ?? null, dto.toOwnerId);
    await this.auditService.log(req.user.id, 'bulk-assign', 'customer', undefined, {
      fromOwnerId: dto.fromOwnerId ?? null,
    }, { toOwnerId: dto.toOwnerId, affected: result.affected });
    return result;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update customer' })
  async update(@Param('id') id: string, @Body() dto: UpdateCustomerDto, @Req() req: any) {
    const before = await this.customersService.findOne(id);
    if (req.user.role === 'vendedor') {
      if (before.ownerId !== req.user.id) {
        throw new ForbiddenException('Access denied');
      }
      delete dto.ownerId;
    }
    const updated = await this.customersService.update(id, dto);
    await this.auditService.log(req.user.id, 'update', 'customer', id, {
      statusId: before.statusId,
      ownerId: before.ownerId,
    }, { ...dto });
    return updated;
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update customer status' })
  async updateStatus(@Param('id') id: string, @Body('statusId') statusId: string, @Req() req: any) {
    const before = await this.customersService.findOne(id);
    if (req.user.role === 'vendedor' && before.ownerId !== req.user.id) {
      throw new ForbiddenException('Access denied');
    }
    const updated = await this.customersService.updateStatus(id, statusId);
    await this.auditService.log(req.user.id, 'update-status', 'customer', id, {
      statusId: before.statusId,
    }, { statusId });
    return updated;
  }

  @Put(':id/assign')
  @ApiOperation({ summary: 'Assign customer to owner (admin only)' })
  async assign(@Param('id') id: string, @Body('ownerId') ownerId: string, @Req() req: any) {
    const before = await this.customersService.findOne(id);
    const updated = await this.customersService.assignOwner(id, ownerId);
    await this.auditService.log(req.user.id, 'assign-owner', 'customer', id, {
      ownerId: before.ownerId,
    }, { ownerId });
    return updated;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete customer' })
  async remove(@Param('id') id: string, @Req() req: any) {
    const before = await this.customersService.findOne(id);
    if (req.user.role === 'vendedor' && before.ownerId !== req.user.id) {
      throw new ForbiddenException('Access denied');
    }
    await this.customersService.remove(id);
    await this.auditService.log(req.user.id, 'delete', 'customer', id, {
      fullName: before.fullName,
    });
    return { message: 'Customer deleted' };
  }
}
