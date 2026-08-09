import { Request } from 'express';
import { UserRole } from './user-role';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    role?: UserRole;
  };
}
