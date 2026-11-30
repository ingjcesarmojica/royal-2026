import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { join } from 'path';
import { DataSource } from 'typeorm';

loadEnv({ path: join(__dirname, '../../../../.env') });
loadEnv();

import { User } from '../modules/users/entities/user.entity';
import { Customer } from '../modules/customers/entities/customer.entity';
import { CustomerStatus } from '../modules/statuses/entities/customer-status.entity';
import { Interaction } from '../modules/interactions/entities/interaction.entity';
import { Message } from '../modules/messages/entities/message.entity';
import { MessageTemplate } from '../modules/messages/templates/entities/message-template.entity';
import { ImportJob } from '../modules/import/entities/import-job.entity';
import { CompanySettings } from '../modules/config/entities/company-settings.entity';
import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { Product } from '../modules/products/entities/product.entity';
import { Quote } from '../modules/quotes/entities/quote.entity';
import { QuoteItem } from '../modules/quotes/entities/quote-item.entity';
import { Tag } from '../modules/tags/entities/tag.entity';
import { Segment } from '../modules/segments/entities/segment.entity';
import { Campaign } from '../modules/campaigns/entities/campaign.entity';

const url = process.env.DATABASE_URL;
const useSsl =
  (process.env.DB_SSL || (process.env.NODE_ENV === 'production' ? 'true' : 'false')) === 'true';

export default new DataSource({
  type: 'postgres',
  ...(url
    ? { url }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        username: process.env.DB_USERNAME || 'royal_crm_user',
        password: process.env.DB_PASSWORD || 'royal_crm_dev_password',
        database: process.env.DB_DATABASE || 'royal_crm',
      }),
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  entities: [
    User,
    Customer,
    CustomerStatus,
    Interaction,
    Message,
    MessageTemplate,
    ImportJob,
    CompanySettings,
    AuditLog,
    Product,
    Quote,
    QuoteItem,
    Tag,
    Segment,
    Campaign,
  ],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  logging: false,
});
