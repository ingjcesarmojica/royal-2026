import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { config as loadEnv } from 'dotenv';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole, AuthProvider } from './modules/users/entities/user.entity';
import { Customer, CustomerSource } from './modules/customers/entities/customer.entity';
import { CustomerStatus } from './modules/statuses/entities/customer-status.entity';
import { CompanySettings } from './modules/config/entities/company-settings.entity';
import { MessageTemplate, TemplateChannel } from './modules/messages/templates/entities/message-template.entity';
import { DEFAULT_STATUSES } from '@royal-crm/shared';

function loadRootEnv(): void {
  let dir = process.cwd();
  for (let i = 0; i < 5; i += 1) {
    const candidate = join(dir, '.env');
    if (existsSync(candidate)) {
      loadEnv({ path: candidate });
      return;
    }
    const parent = join(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  loadEnv();
}

async function runSeed(dataSource: DataSource) {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@royalcrm.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    const userRepo = dataSource.getRepository(User);
    const statusRepo = dataSource.getRepository(CustomerStatus);
    const settingsRepo = dataSource.getRepository(CompanySettings);
    const templateRepo = dataSource.getRepository(MessageTemplate);

    const existingAdmin = await userRepo.findOne({ where: { email: adminEmail } });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await userRepo.save(userRepo.create({
        fullName: 'Administrador',
        email: adminEmail,
        password: hashedPassword,
        role: UserRole.ADMIN,
        authProvider: AuthProvider.PASSWORD,
      }));
      console.log(`Admin user created: ${adminEmail}`);
    }

    const statusCount = await statusRepo.count();
    if (statusCount === 0) {
      for (const s of DEFAULT_STATUSES) {
        await statusRepo.save(statusRepo.create(s));
      }
      console.log('Default statuses created');
    }

    // Plantillas por defecto de desarrollo. Se sincronizan siempre (upsert por
    // nombre+canal) para que cualquier entorno quede idéntico, sin borrar las
    // plantillas personalizadas que el usuario haya creado con otros nombres.
    const defaultTemplates = [
      {
        channel: TemplateChannel.WHATSAPP,
        name: 'Saludo inicial',
        subject: '' ,
        body: 'Hola {{nombre}}, ¿cómo estás? Te escribe el equipo de Royal Gaming. Nos gustaría conversar sobre las soluciones que tenemos para {{empresa}}. ¿Tienes un momento?',
      },
      {
        channel: TemplateChannel.WHATSAPP,
        name: 'Seguimiento de cotización',
        subject: '' ,
        body: 'Hola {{nombre}}, espero que estés muy bien. Quería dar seguimiento a la cotización que te envié para {{empresa}}. ¿Tienes alguna pregunta o necesitas que te reenvíe los detalles?',
      },
      {
        channel: TemplateChannel.WHATSAPP,
        name: 'Confirmación de compra',
        subject: '' ,
        body: '¡Gracias {{nombre}}! Confirmamos la compra de {{empresa}}. Nuestro equipo se pondrá en contacto contigo para coordinar la entrega e instalación. ¡Excelente decisión!',
      },
      {
        channel: TemplateChannel.EMAIL,
        name: 'Presentación corporativa',
        subject: 'Royal Gaming — Soluciones para {{empresa}}',
        body: 'Estimado(a) {{nombre}},\n\nNos ponemos en contacto desde Royal Gaming para presentarle nuestra línea de terminales de juego y soluciones técnicas. Estamos seguros de que podemos aportar valor a {{empresa}}.\n\nQuedamos atentos a sus comentarios.\n\nCordialmente,\nEquipo Royal Gaming',
      },
      {
        channel: TemplateChannel.EMAIL,
        name: 'Cotización de seguimiento',
        subject: 'Seguimiento a su cotización — Royal Gaming',
        body: 'Estimado(a) {{nombre}},\n\nEsperamos que se encuentre muy bien. Deseamos hacerle seguimiento a la cotización enviada a {{empresa}} y resolver cualquier duda que pueda tener.\n\nSi lo prefiere, con gusto agendamos una llamada al número {{telefono}}.\n\nCordialmente,\nEquipo Royal Gaming',
      },
      {
        channel: TemplateChannel.EMAIL,
        name: 'Bienvenida',
        subject: '¡Bienvenido a {{empresa}}, {{nombre}}! 🎉',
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
        name: 'Promoción',
        subject: '🎁 Oferta especial para {{nombre}} de {{empresa}}',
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
    let createdTemplates = 0;
    let updatedTemplates = 0;
    for (const t of defaultTemplates) {
      const existing = await templateRepo.findOne({
        where: { name: t.name, channel: t.channel },
      });
      if (existing) {
        existing.subject = t.subject;
        existing.body = t.body;
        await templateRepo.save(existing);
        updatedTemplates += 1;
      } else {
        await templateRepo.save(templateRepo.create(t));
        createdTemplates += 1;
      }
    }
    if (createdTemplates > 0 || updatedTemplates > 0) {
      console.log(
        `Default message templates synced (${createdTemplates} creadas, ${updatedTemplates} actualizadas)`,
      );
    }

    const existingSettings = await settingsRepo.findOne({ where: { id: 1 } });
    if (!existingSettings) {
      await settingsRepo.save(settingsRepo.create({
        id: 1,
        companyName: process.env.APP_NAME || 'Royal CRM 2026',
        timezone: 'America/Bogota',
      }));
      console.log('Default company settings created');
    }

    const customerRepo = dataSource.getRepository(Customer);
    const customerCount = await customerRepo.count();
    if (customerCount === 0) {
      const admin = await userRepo.findOne({ where: { email: adminEmail } });
      const statuses = await statusRepo.find({ order: { order: 'ASC' } });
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
      console.log('3 test customers created');
    }

    console.log('Seed completed!');
  } catch (error) {
    console.error('Seed failed:', error);
  }
}

function assertProductionSecrets(): void {
  if (process.env.NODE_ENV !== 'production') return;
  const secret = process.env.JWT_SECRET || '';
  const unsafe =
    !secret ||
    secret === 'royal-crm-secret' ||
    secret.includes('change-me') ||
    secret.includes('your-super-secret');
  if (unsafe) {
    throw new Error(
      'JWT_SECRET no es seguro en producción. Define un secreto aleatorio de 32+ caracteres en las variables de entorno.',
    );
  }
}

async function bootstrap() {
  loadRootEnv();
  assertProductionSecrets();

  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
      'https://royal-crm-2026.onrender.com',
      'https://royalgaming-crm-web.onrender.com',
      'https://royal-2026-web.vercel.app',
      ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerEnabled =
    process.env.SWAGGER_ENABLED === 'true' ||
    (process.env.NODE_ENV !== 'production' && process.env.SWAGGER_ENABLED !== 'false');

  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('Royal CRM 2026')
      .setDescription('API del sistema CRM Royal 2026')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = process.env.PORT || 3001;

  const dataSource = app.get(DataSource);
  if (process.env.DB_AUTO_MIGRATE === 'true') {
    await dataSource.runMigrations();
    console.log('Database migrations applied');
  }
  if (process.env.SEED_ON_BOOT === 'true') {
    await runSeed(dataSource);
  }

  await app.listen(port);
  console.log(`Royal CRM API running on http://localhost:${port}`);
  if (swaggerEnabled) {
    console.log(`Swagger docs: http://localhost:${port}/api/docs`);
  }
}
bootstrap();
