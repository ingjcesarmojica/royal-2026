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
import { TagsService } from './tags.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Tags')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tags')
export class TagsController {
  constructor(private tagsService: TagsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar etiquetas' })
  findAll() {
    return this.tagsService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Crear etiqueta' })
  create(@Body() body: { name: string; color?: string }) {
    return this.tagsService.create(body.name, body.color);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar etiqueta' })
  update(@Param('id') id: string, @Body() body: { name?: string; color?: string }) {
    return this.tagsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar etiqueta' })
  async remove(@Param('id') id: string) {
    await this.tagsService.remove(id);
    return { message: 'Etiqueta eliminada' };
  }

  @Put('customer/:customerId')
  @ApiOperation({ summary: 'Asignar etiquetas a un cliente' })
  assign(
    @Param('customerId') customerId: string,
    @Body() body: { tagIds: string[] },
  ) {
    return this.tagsService.assignToCustomer(customerId, body.tagIds || []);
  }
}