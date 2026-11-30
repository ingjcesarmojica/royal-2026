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
import { CampaignsService } from './campaigns.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('campaigns')
export class CampaignsController {
  constructor(private campaignsService: CampaignsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar campañas' })
  findAll() {
    return this.campaignsService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Crear campaña' })
  create(
    @Body()
    body: {
      name: string;
      subject?: string;
      bodyHtml: string;
      segmentId?: string | null;
      tagIds?: string[] | null;
    },
  ) {
    return this.campaignsService.create(body);
  }

  @Get(':id/audience')
  @ApiOperation({ summary: 'Estimar destinatarios' })
  audience(@Param('id') id: string) {
    return this.campaignsService.audience(id);
  }

  @Post(':id/send')
  @ApiOperation({ summary: 'Enviar campaña masiva' })
  send(@Param('id') id: string) {
    return this.campaignsService.send(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar campaña' })
  update(@Param('id') id: string, @Body() body: any) {
    return this.campaignsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar campaña' })
  async remove(@Param('id') id: string) {
    await this.campaignsService.remove(id);
    return { message: 'Campaña eliminada' };
  }
}