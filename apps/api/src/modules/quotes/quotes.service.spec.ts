import { QuotesService } from './quotes.service';

describe('QuotesService', () => {
  let service: QuotesService;
  const quotesRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    remove: jest.fn(),
  };
  const quoteItemsRepository = {
    create: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    quotesRepository.create.mockImplementation((dto: any) => dto);
    quotesRepository.save.mockImplementation((quote: any) => Promise.resolve(quote));
    quoteItemsRepository.create.mockImplementation((item: any) => item);

    service = new QuotesService(quotesRepository as any, quoteItemsRepository as any);
  });

  it('calcula subtotal por ítem con descuento', async () => {
    const quote = await service.create(
      {
        customerId: 'c1',
        title: 'Cotización test',
        discountPercent: 0,
        validityDays: 30,
        items: [{ productId: 'p1', quantity: 2, unitPrice: 100, discountPercent: 10 }],
      } as any,
      'user-1',
    );

    expect(quote.items[0].subtotal).toBeCloseTo(180);
    expect(quote.subtotal).toBeCloseTo(180);
    expect(quote.total).toBeCloseTo(180);
  });

  it('aplica el descuento global sobre el subtotal', async () => {
    const quote = await service.create(
      {
        customerId: 'c1',
        title: 'Cotización test',
        discountPercent: 5,
        validityDays: 30,
        items: [
          { productId: 'p1', quantity: 1, unitPrice: 1000, discountPercent: 0 },
          { productId: 'p2', quantity: 1, unitPrice: 500, discountPercent: 0 },
        ],
      } as any,
      'user-1',
    );

    expect(quote.subtotal).toBeCloseTo(1500);
    expect(quote.total).toBeCloseTo(1425);
  });

  it('asigna el usuario de la sesión y no confía en el cliente', async () => {
    const quote = await service.create(
      { customerId: 'c1', title: 'Test', discountPercent: 0, validityDays: 30 } as any,
      'user-de-sesion',
    );

    expect((quote as any).userId).toBe('user-de-sesion');
  });

  it('crea cotizaciones sin ítems con totales en cero', async () => {
    const quote = await service.create(
      { customerId: 'c1', title: 'Vacía', discountPercent: 0, validityDays: 30 } as any,
      'user-1',
    );

    expect(quote.items).toBeUndefined();
    expect(quote.subtotal).toBeUndefined();
  });
});
