import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './entities/customer.entity';
import { CustomerStatus } from '../statuses/entities/customer-status.entity';
import { Quote } from '../quotes/entities/quote.entity';
import { Message } from '../messages/entities/message.entity';
import { Interaction } from '../interactions/entities/interaction.entity';
import { CustomersService } from './customers.service';
import { CustomersController } from './customers.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([Customer, CustomerStatus, Quote, Message, Interaction]), AuditModule],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}
