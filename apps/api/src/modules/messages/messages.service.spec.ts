import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MessagesService } from './messages.service';

describe('MessagesService', () => {
  let service: MessagesService;
  const messagesRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const customersRepository = { findOne: jest.fn(), save: jest.fn() };
  const templatesRepository = { findOne: jest.fn() };
  const whatsappService = { configured: false, sendText: jest.fn() };
  const emailService = { provider: 'smtp', send: jest.fn() };

  const customer = {
    id: 'c1',
    fullName: 'Ana Test',
    company: 'ACME Gaming',
    email: 'ana@acme.com',
    phone: '+57 300 000 0000',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    messagesRepository.create.mockImplementation((dto: any) => dto);
    messagesRepository.save.mockImplementation((m: any) => Promise.resolve({ ...m, id: 'm1' }));

    service = new MessagesService(
      messagesRepository as any,
      customersRepository as any,
      templatesRepository as any,
      whatsappService as any,
      { isConnected: () => false } as any,
      emailService as any,
    );
  });

  describe('renderTemplate', () => {
    it('reemplaza las variables del cliente', () => {
      const result = (service as any).renderTemplate(
        'Hola {{nombre}}, de {{empresa}} ({{telefono}})',
        customer,
        null,
      );
      expect(result).toBe('Hola Ana Test, de ACME Gaming (+57 300 000 0000)');
    });

    it('reemplaza variables desconocidas con cadena vacía', () => {
      const result = (service as any).renderTemplate('Valor: {{inexistente}}', customer, null);
      expect(result).toBe('Valor: ');
    });

    it('respeta los espacios dentro de las llaves', () => {
      const result = (service as any).renderTemplate('Hola {{ nombre }}', customer, null);
      expect(result).toBe('Hola Ana Test');
    });
  });

  describe('create', () => {
    it('lanza NotFoundException si el cliente no existe', async () => {
      customersRepository.findOne.mockResolvedValue(null);

      await expect(
        service.create({
          customerId: 'inexistente',
          channel: 'whatsapp',
          direction: 'out',
          payload: { content: 'hola' },
        } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('lanza BadRequestException si el contenido está vacío', async () => {
      customersRepository.findOne.mockResolvedValue(customer);

      await expect(
        service.create({
          customerId: 'c1',
          channel: 'whatsapp',
          direction: 'out',
          payload: { content: '   ' },
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('persiste mensajes entrantes sin despacharlos', async () => {
      customersRepository.findOne.mockResolvedValue(customer);
      messagesRepository.findOne.mockResolvedValue({ id: 'm1', status: 'pendiente' });

      const result = await service.create({
        customerId: 'c1',
        channel: 'whatsapp',
        direction: 'in',
        payload: { content: 'Mensaje recibido' },
      } as any);

      expect(result.id).toBe('m1');
      expect(whatsappService.sendText).not.toHaveBeenCalled();
      expect(emailService.send).not.toHaveBeenCalled();
    });
  });

  describe('getChannelsStatus', () => {
    it('reporta whatsapp como no configurado cuando faltan credenciales', async () => {
      const status = await service.getChannelsStatus();
      expect(status.whatsapp.configured).toBe(false);
      expect(status.email.provider).toBe('smtp');
    });
  });
});
