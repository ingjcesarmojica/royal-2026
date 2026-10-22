import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from './roles.decorator';

function createMockContext(user?: { role: string }): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('permite el acceso cuando el endpoint no requiere roles', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(createMockContext(undefined))).toBe(true);
  });

  it('bloquea el acceso cuando no hay usuario autenticado (fail-closed)', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    expect(guard.canActivate(createMockContext(undefined))).toBe(false);
  });

  it('permite el acceso cuando el rol del usuario está en los requeridos', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin', 'manager']);
    expect(guard.canActivate(createMockContext({ role: 'manager' }))).toBe(true);
  });

  it('bloquea el acceso cuando el rol del usuario no está en los requeridos', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    expect(guard.canActivate(createMockContext({ role: 'vendedor' }))).toBe(false);
  });

  it('expone la clave ROLES_KEY estable', () => {
    expect(ROLES_KEY).toBe('roles');
  });
});
