import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Message } from '../messages/entities/message.entity';
import { Customer } from '../customers/entities/customer.entity';
import { TrackingController } from './tracking.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Message, Customer])],
  controllers: [TrackingController],
})
export class TrackingModule {}