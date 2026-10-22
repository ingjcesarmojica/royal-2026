import * as bcrypt from 'bcryptjs';
import { DEFAULT_STATUSES } from '@royal-crm/shared';
import dataSource from '../data-source';
import { User, UserRole, AuthProvider } from '../../modules/users/entities/user.entity';
import { Customer, CustomerSource } from '../../modules/customers/entities/customer.entity';
import { CustomerStatus } from '../../modules/statuses/entities/customer-status.entity';
import { CompanySettings } from '../../modules/config/entities/company-settings.entity';

async function seed() {
  await dataSource.initialize();
  console.log('Database connected for seeding...');

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@royalcrm.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  const userRepository = dataSource.getRepository(User);
  const statusRepository = dataSource.getRepository(CustomerStatus);
  const settingsRepository = dataSource.getRepository(CompanySettings);

  const existingAdmin = await userRepository.findOne({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await userRepository.save(
      userRepository.create({
        fullName: 'Administrador',
        email: adminEmail,
        password: hashedPassword,
        role: UserRole.ADMIN,
        authProvider: AuthProvider.PASSWORD,
      }),
    );
    console.log(`✅ Admin user created: ${adminEmail}`);
  }

  const existingStatuses = await statusRepository.count();
  if (existingStatuses === 0) {
    for (const status of DEFAULT_STATUSES) {
      await statusRepository.save(statusRepository.create(status));
    }
    console.log('✅ Default statuses created');
  }

  const existingSettings = await settingsRepository.findOne({ where: { id: 1 } });
  if (!existingSettings) {
    await settingsRepository.save(
      settingsRepository.create({
        id: 1,
        companyName: process.env.APP_NAME || 'Royal CRM 2026',
        timezone: 'America/Bogota',
      }),
    );
    console.log('✅ Default company settings created');
  }

  const customerCount = await dataSource.getRepository(Customer).count();
  if (customerCount === 0) {
    const customerRepo = dataSource.getRepository(Customer);
    const admin = await userRepository.findOne({ where: { email: adminEmail } });
    const statuses = await statusRepository.find({ order: { order: 'ASC' } });
    const statusMap: Record<string, number> = {};
    for (const s of statuses) statusMap[s.name] = s.id;

    const testCustomers = [
      {
        fullName: 'Carlos Mendoza',
        company: 'Mendoza Gaming S.A.S',
        email: 'carlos@mendozagaming.com',
        phone: '+57 310 234 5678',
        address: 'Carrera 15 #82-35, Chapinero, Bogotá',
        source: CustomerSource.MANUAL,
        statusId: String(statusMap['Contactado'] || statuses[1]?.id),
        ownerId: admin?.id,
        notes: 'Interesado en 2 ruletas para su sala de billar en Chapinero',
      },
      {
        fullName: 'María Fernanda López',
        company: 'Royal Slots Colombia',
        email: 'maria@royalslots.co',
        phone: '+57 321 876 5432',
        address: 'Calle 72 #10-20, Barrio España, Bogotá',
        source: CustomerSource.WEB_FORM,
        statusId: String(statusMap['En negociación'] || statuses[3]?.id),
        ownerId: admin?.id,
        notes: 'Cotización enviada por 3 terminales. Sede en Barrio España.',
      },
      {
        fullName: 'Andrés Felipe Restrepo',
        company: 'Apuestas del Valle',
        email: 'andres@apuestasvalle.com',
        phone: '+57 300 555 1234',
        address: 'Avenida Caracas #48-15, Santa Fe, Bogotá',
        source: CustomerSource.CSV_IMPORT,
        statusId: String(statusMap['Ganado'] || statuses[4]?.id),
        ownerId: admin?.id,
        notes: 'Cliente cerrado. Compra confirmada: 1 gabinete premium.',
      },
    ];

    for (const c of testCustomers) {
      await customerRepo.save(customerRepo.create(c));
    }
    console.log('✅ 3 test customers created');
  }

  console.log('🎉 Seeding completed!');
  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
});
