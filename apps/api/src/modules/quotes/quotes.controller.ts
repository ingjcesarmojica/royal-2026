import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { QuotesService } from './quotes.service';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { UpdateQuoteDto } from './dto/update-quote.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuditService } from '../audit/audit.service';

@ApiTags('Quotes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('quotes')
export class QuotesController {
  constructor(
    private quotesService: QuotesService,
    private auditService: AuditService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new quote' })
  async create(@Body() dto: CreateQuoteDto, @Request() req: any) {
    const quote = await this.quotesService.create(dto, req.user.id);
    await this.auditService.log(req.user.id, 'create', 'quote', quote.id, undefined, {
      title: quote.title,
      total: quote.total,
    });
    return quote;
  }

  @Get()
  @ApiOperation({ summary: 'Get all quotes' })
  @ApiQuery({ name: 'customerId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'userId', required: false })
  async findAll(
    @Request() req: any,
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
    @Query('userId') userId?: string,
  ) {
    // Aislamiento: vendedor ve solo las suyas; admin ve todas
    const scopedUserId = req.user.role === 'vendedor' ? req.user.id : userId;
    return this.quotesService.findAll({ customerId, status, userId: scopedUserId });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get quote statistics' })
  async getStats() {
    return this.quotesService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get quote by ID' })
  async findOne(@Param('id') id: string, @Request() req: any) {
    const quote = await this.quotesService.findOne(id);
    if (req.user.role === 'vendedor' && quote.userId !== req.user.id) {
      throw new ForbiddenException('Access denied');
    }
    return quote;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update quote' })
  async update(@Param('id') id: string, @Body() dto: UpdateQuoteDto, @Request() req: any) {
    const existing = await this.quotesService.findOne(id);
    if (req.user.role === 'vendedor' && existing.userId !== req.user.id) {
      throw new ForbiddenException('Access denied');
    }
    const quote = await this.quotesService.update(id, dto);
    await this.auditService.log(req.user.id, 'update', 'quote', id, undefined, {
      status: quote.status,
      total: quote.total,
    });
    return quote;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete quote' })
  async remove(@Param('id') id: string, @Request() req: any) {
    const existing = await this.quotesService.findOne(id);
    if (req.user.role === 'vendedor' && existing.userId !== req.user.id) {
      throw new ForbiddenException('Access denied');
    }
    await this.quotesService.remove(id);
    await this.auditService.log(req.user.id, 'delete', 'quote', id);
    return { message: 'Quote deleted' };
  }
}
