import * as bcrypt from 'bcryptjs';
import { DEFAULT_STATUSES } from '@royal-crm/shared';
import dataSource from '../data-source';
import { User, UserRole, AuthProvider } from '../../modules/users/entities/user.entity';
import { Customer, CustomerSource } from '../../modules/customers/entities/customer.entity';
import { CustomerStatus } from '../../modules/statuses/entities/customer-status.entity';
import { CompanySettings } from '../../modules/config/entities/company-settings.entity';
import { MessageTemplate, TemplateChannel } from '../../modules/messages/templates/entities/message-template.entity';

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

  const templateRepository = dataSource.getRepository(MessageTemplate);
  const existingTemplates = await templateRepository.count();
  if (existingTemplates === 0) {
    const emailTemplates = [
      {
        channel: TemplateChannel.EMAIL,
        name: 'Bienvenida',
        subject: '¡Bienvenido a {{empresa}}, {{nombre}}! 🎉',
        isDefault: true,
        variables: [],
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333;">
  <div style="background:linear-gradient(135deg,#7c3aed,#a855f7);padding:32px;text-align:center;border-radius:12px 12px 0 0;">
    <h1 style="color:#fff;margin:0;font-size:26px;">¡Bienvenido {{nombre}}! 🎉</h1>
  </div>
  <div style="padding:28px;background:#f9fafb;">
    <p style="font-size:16px;">Hola <strong>{{nombre}}</strong>,</p>
    <p style="font-size:16px;">Gracias por confiar en <strong>{{empresa}}</strong>. Estamos felices de tenerte como cliente.</p>
    <p style="font-size:16px;">Nuestro equipo está a tu disposición para lo que necesites.</p>
    <div style="text-align:center;margin:28px 0;">
      <a href="https://tudominio.com" style="background:#7c3aed;color:#fff;padding:14px 28px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block;">Visitar mi cuenta</a>
    </div>
    <p style="font-size:14px;color:#6b7280;">Saludos cordiales,<br/>El equipo de <strong>{{empresa}}</strong></p>
  </div>
  <div style="text-align:center;padding:16px;font-size:12px;color:#9ca3af;">© 2026 {{empresa}}. Todos los derechos reservados.</div>
</div>`,
      },
      {
        channel: TemplateChannel.EMAIL,
        name: 'Seguimiento',
        subject: '¿Cómo va todo, {{nombre}}? Te contactamos de {{empresa}}',
        isDefault: false,
        variables: [],
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333;">
  <div style="background:#0ea5e9;padding:28px;text-align:center;border-radius:12px 12px 0 0;">
    <h2 style="color:#fff;margin:0;">Hola {{nombre}} 👋</h2>
  </div>
  <div style="padding:28px;background:#f9fafb;">
    <p style="font-size:16px;">Te escribimos de <strong>{{empresa}}</strong> para saber cómo va todo.</p>
    <p style="font-size:16px;">¿Tienes alguna duda o podemos ayudarte con algo más?</p>
    <div style="text-align:center;margin:28px 0;">
      <a href="https://tudominio.com/contacto" style="background:#0ea5e9;color:#fff;padding:14px 28px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block;">Contactar ahora</a>
    </div>
    <p style="font-size:14px;color:#6b7280;">Quedamos atentos,<br/><strong>{{empresa}}</strong></p>
  </div>
</div>`,
      },
      {
        channel: TemplateChannel.EMAIL,
        name: 'Promoción',
        subject: '🎁 Oferta especial para {{nombre}} de {{empresa}}',
        isDefault: false,
        variables: [],
        body: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333;">
  <div style="background:#f59e0b;padding:32px;text-align:center;border-radius:12px 12px 0 0;">
    <h1 style="color:#fff;margin:0;font-size:26px;">🎁 ¡Oferta especial!</h1>
  </div>
  <div style="padding:28px;background:#fffbeb;">
    <p style="font-size:16px;">Hola <strong>{{nombre}}</strong>,</p>
    <p style="font-size:16px;">Preparamos una <strong>promoción exclusiva</strong> para ti en <strong>{{empresa}}</strong>.</p>
    <div style="text-align:center;margin:24px 0;">
      <img src="https://via.placeholder.com/500x200/f59e0b/ffffff?text=Oferta+Especial" alt="Oferta" style="max-width:100%;border-radius:10px;" />
    </div>
    <div style="text-align:center;margin:28px 0;">
      <a href="https://tudominio.com/ofertas" style="background:#f59e0b;color:#fff;padding:14px 28px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block;">Ver promoción</a>
    </div>
    <p style="font-size:14px;color:#6b7280;">¡No te lo pierdas!<br/><strong>{{empresa}}</strong></p>
  </div>
</div>`,
      },
    ];
    for (const t of emailTemplates) {
      await templateRepository.save(templateRepository.create(t));
    }
    console.log('✅ 3 plantillas de correo creadas (Bienvenida marcada por defecto)');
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
