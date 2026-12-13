import type { Request, Response } from 'express';
import { parseBody } from '../../middleware/validate.js';
import { loginSchema, registerSchema } from './auth.schema.js';
import * as authService from './auth.service.js';

/**
 * Controllers stay thin: parse, delegate, serialise. All rules live in the
 * service so they can be tested without an HTTP layer.
 */

export async function register(req: Request, res: Response): Promise<void> {
  const input = parseBody(registerSchema, req);
  const result = await authService.register(input);
  res.status(201).json(result);
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = parseBody(loginSchema, req);
  const result = await authService.login(input);
  res.status(200).json(result);
}
