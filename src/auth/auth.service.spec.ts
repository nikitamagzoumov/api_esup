import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma.service';
import { AuthService } from './auth.service';
import { parseStringPromise } from 'xml2js';

jest.mock('xml2js', () => ({
  parseStringPromise: jest.fn(),
}));

type PrismaMock = {
  user: {
    findFirst: jest.Mock;
  };
};

type JwtServiceMock = {
  sign: jest.Mock;
};

const createPrismaMock = (): PrismaMock => ({
  user: {
    findFirst: jest.fn(),
  },
});

const createJwtServiceMock = (): JwtServiceMock => ({
  sign: jest.fn(),
});

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  let jwtService: JwtServiceMock;

  beforeEach(() => {
    prisma = createPrismaMock();
    jwtService = createJwtServiceMock();
    service = new AuthService(jwtService as unknown as JwtService, prisma as unknown as PrismaService);
    
    // Mock global fetch
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('loginWithCas', () => {
    it('returns a JWT token if user exists in database', async () => {
      prisma.user.findFirst.mockResolvedValueOnce({
        id: 'user-123',
        email: 'student@test.fr',
        role: 'STUDENT',
      });
      jwtService.sign.mockReturnValueOnce('signed-jwt-token');

      const token = await service.loginWithCas('student@test.fr');

      expect(prisma.user.findFirst).toHaveBeenCalledWith({ where: { email: 'student@test.fr' } });
      expect(jwtService.sign).toHaveBeenCalledWith({ sub: 'user-123', role: 'STUDENT' });
      expect(token).toBe('signed-jwt-token');
    });

    it('throws UnauthorizedException if user does not exist', async () => {
      prisma.user.findFirst.mockResolvedValueOnce(null);

      await expect(service.loginWithCas('unknown@test.fr')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('casCallback', () => {
    it('validates ticket and logs user in if validation succeeds', async () => {
      const mockXml = '<xml>mock</xml>';
      const mockParsedXml = {
        'cas:serviceResponse': {
          'cas:authenticationSuccess': [
            {
              'cas:attributes': [
                {
                  'cas:mail': ['student@test.fr'],
                },
              ],
            },
          ],
        },
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        text: jest.fn().mockResolvedValueOnce(mockXml),
      });
      (parseStringPromise as jest.Mock).mockResolvedValueOnce(mockParsedXml);

      prisma.user.findFirst.mockResolvedValueOnce({
        id: 'user-123',
        email: 'student@test.fr',
        role: 'STUDENT',
      });
      jwtService.sign.mockReturnValueOnce('signed-jwt-token');

      const token = await service.casCallback('ST-12345');

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('https://cas.unistra.fr/cas/serviceValidate?ticket=ST-12345'),
      );
      expect(parseStringPromise).toHaveBeenCalledWith(mockXml);
      expect(token).toBe('signed-jwt-token');
    });
  });
});
