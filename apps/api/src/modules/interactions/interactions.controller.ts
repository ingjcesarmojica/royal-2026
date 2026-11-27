import { Controller, Get, Post, Delete, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InteractionsService } from './interactions.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuditService } from '../audit/audit.service';

@ApiTags('Interactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('interactions')
export class InteractionsController {
  constructor(
    private interactionsService: InteractionsService,
    private auditService: AuditService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new interaction' })
  async create(@Body() dto: CreateInteractionDto, @Req() req: any) {
    const interaction = await this.interactionsService.create({
      ...dto,
      userId: req.user.id,
    }, req.user);
    await this.auditService.log(req.user.id, 'create', 'interaction', interaction.id, undefined, {
      customerId: dto.customerId,
      type: dto.type,
    });
    return interaction;
  }

  @Get('customer/:customerId')
  @ApiOperation({ summary: 'Get interactions by customer' })
  async findByCustomer(@Param('customerId') customerId: string, @Req() req: any) {
    return this.interactionsService.findByCustomer(customerId, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete interaction' })
  async remove(@Param('id') id: string, @Req() req: any) {
    await this.interactionsService.remove(id);
    await this.auditService.log(req.user.id, 'delete', 'interaction', id);
    return { message: 'Interaction deleted' };
  }
}
