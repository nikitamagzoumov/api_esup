import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma.service';
import { CasResponse } from './types';
import { parseStringPromise } from 'xml2js';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async casCallback(ticket: string) {
    const apiBase = process.env.API_URL || 'https://esup-stages-api.onrender.com/api/v1';
    const service = process.env.CAS_SERVICE_URL || `${apiBase}/auth/cas/callback`;

    const response = await fetch(
      `https://cas.unistra.fr/cas/serviceValidate?ticket=${ticket}&service=${encodeURIComponent(service)}`,
    );

    const xml = await response.text();
    const parsed = await parseStringPromise(xml) as CasResponse;

    const success = parsed['cas:serviceResponse']['cas:authenticationSuccess'][0];
    const attrs   = success['cas:attributes'][0];
    const mail:        string = attrs['cas:mail'][0];

    return this.loginWithCas(mail);
  }

  async loginWithCas(email: string) {
    const user = await this.prisma.user.findFirst({ where: { email } });

    if (!user) throw new UnauthorizedException('Utilisateur introuvable');

    return this.jwtService.sign({
      sub: user.id,
      role: user.role,
    });
  }
}