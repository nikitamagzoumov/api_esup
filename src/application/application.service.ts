import { ForbiddenException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Application } from '../generated/prisma/client';
import { PrismaClientKnownRequestError } from '../generated/prisma/internal/prismaNamespace';

@Injectable()
export class ApplicationService {
  constructor(private prisma: PrismaService) {}

  async findAllOfStudent(studentId: string): Promise<Application[]> {
    return this.prisma.application.findMany({
      where: {
        studentId: studentId
      },
      include: {
        offer: true
      }
    });
  }

  async findAllOfOffer(offerId: string): Promise<Application[]> {
    return this.prisma.application.findMany({
      where: {
        offerId: offerId
      },
      include: {
        submittedBy: {
          include: {
            user: true
          }
        }
      }
    });
  }

  async findOne(id: string): Promise<Application | null> {
    return this.prisma.application.findUnique({
      where: {
        id: id,
      },
      include: {
        offer: true,
        submittedBy: {
          include: {
            user: true
          }
        }
      },
    });
  }

  async create(offerId: string, userId: string) {
    try {
      return await this.prisma.application.create({
        data: {
          offer: {
            connect: {
              id: offerId,
            },
          },
          submittedBy: {
            connect: {
              userId: userId,
            },
          },
          date: new Date(),
        },
      });
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Offre ou étudiant non trouvé');
      }
      throw new InternalServerErrorException("Impossible de créer la candidature");
    }
  }

  async delete(id: string, userId: string) {
      const application = await this.prisma.application.findUnique({
        where: {
          id: id,
        },
        include: {
          submittedBy: true
        }
      });

      if (!application) {
        throw new NotFoundException();
      }

      if (application.submittedBy.userId !== userId) {
        throw new ForbiddenException("Vous n'êtes pas autorisé à modifier cette candidature");
      }

      return this.prisma.application.delete({
        where: {
          id: id
        }
      });
  }
}
