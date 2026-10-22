import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../../common/roles.decorator';
import { RolesGuard } from '../../common/roles.guard';
import { AuditService } from '../audit/audit.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(
    private usersService: UsersService,
    private auditService: AuditService,
  ) {}

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Create a new user (admin only)' })
  async create(@Body() dto: CreateUserDto, @Req() req: any) {
    const user = await this.usersService.create(dto);
    await this.auditService.log(req.user.id, 'create', 'user', user.id, undefined, {
      email: user.email,
      role: user.role,
    });
    return user;
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Get all users (admin only)' })
  async findAll() {
    return this.usersService.findAll();
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active users (for dropdowns)' })
  async findActive() {
    return this.usersService.findActive();
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Get user by ID (admin only)' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Update user (admin only)' })
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto, @Req() req: any) {
    const user = await this.usersService.update(id, dto);
    await this.auditService.log(req.user.id, 'update', 'user', id, undefined, {
      fullName: user.fullName,
      role: user.role,
      active: user.active,
    });
    return user;
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Deactivate user (admin only)' })
  async deactivate(@Param('id') id: string, @Req() req: any) {
    const user = await this.usersService.deactivate(id);
    await this.auditService.log(req.user.id, 'deactivate', 'user', id);
    return user;
  }
}
