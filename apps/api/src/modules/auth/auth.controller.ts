import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { AuthenticatedRequest } from './auth.types';
import { UseAuth } from './use-auth.decorator';

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(12),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

@Controller('/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('/register')
  async register(@Body() body: unknown) {
    const data = RegisterSchema.parse(body);
    return this.auth.register(data.email, data.password);
  }

  @Post('/login')
  async login(@Body() body: unknown) {
    const data = LoginSchema.parse(body);
    return this.auth.login(data.email, data.password);
  }

  @Get('/me')
  @UseAuth()
  async me(@Req() req: AuthenticatedRequest) {
    return { userId: req.user.sub, email: req.user.email };
  }
}

