import { Router } from 'express';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as authController from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', asyncHandler(authController.register));
authRouter.post('/login', asyncHandler(authController.login));
