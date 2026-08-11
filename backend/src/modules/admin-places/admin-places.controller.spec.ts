import { GUARDS_METADATA } from '@nestjs/common/constants';
import { AdminGuard } from '../../auth/admin.guard';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { AdminPlacesController } from './admin-places.controller';

describe('AdminPlacesController', () => {
  it('applies authentication and administrator guards to every endpoint', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, AdminPlacesController) as unknown[];

    expect(guards).toEqual([BetterAuthGuard, AdminGuard]);
  });

  it('does not expose a DELETE handler', () => {
    expect(Object.getOwnPropertyNames(AdminPlacesController.prototype)).not.toContain('remove');
  });
});
