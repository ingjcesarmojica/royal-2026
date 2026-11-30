import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SegmentsService } from './segments.service';
import { SegmentRules } from './entities/segment.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Segments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('segments')
export class SegmentsController {
  constructor(private segmentsService: SegmentsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar segmentos' })
  findAll() {
    return this.segmentsService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Crear segmento dinámico' })
  create(@Body() body: { name: string; rules: SegmentRules }) {
    return this.segmentsService.create(body.name, body.rules);
  }

  @Get(':id/count')
  @ApiOperation({ summary: 'Contar clientes del segmento' })
  count(@Param('id') id: string) {
    return this.segmentsService.count(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar segmento' })
  update(
    @Param('id') id: string,
    @Body() body: { name?: string; rules?: SegmentRules },
  ) {
    return this.segmentsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar segmento' })
  async remove(@Param('id') id: string) {
    await this.segmentsService.remove(id);
    return { message: 'Segmento eliminado' };
  }
}