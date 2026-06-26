import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Internship, OfferStatus } from '../generated/prisma/client';

@Injectable()
export class InternshipService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<Internship[]> {
    return this.prisma.internship.findMany();
  }

  async findOne(id: string): Promise<Internship | null> {
    return this.prisma.internship.findUnique({
      where: {
        id: id,
      },
      include: {
        offer: true
      }
    });
  }

  async create(studentId: string, offerId?: string): Promise<Internship> {
    return this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findUnique({
        where: { id: studentId },
        select: { id: true },
      });

      if (!student) {
        throw new NotFoundException("Etudiant introuvable");
      }

      const existingInternship = await tx.internship.findUnique({
        where: { studentId },
        select: { id: true },
      });

      if (existingInternship) {
        throw new ConflictException("Cet étudiant a déjà un stage");
      }

      let resolvedOfferId = offerId;

      if (resolvedOfferId) {
        const existingOffer = await tx.offer.findUnique({
          where: { id: resolvedOfferId },
          select: { id: true, internship: { select: { id: true } } },
        });

        if (!existingOffer) {
          throw new NotFoundException("Offre introuvable");
        }

        if (existingOffer.internship) {
          throw new ConflictException("Cette offre est déjà associée à un stage");
        }
      } else {
        const autoOffer = await tx.offer.create({
          data: {
            status: OfferStatus.PROVIDED,
          },
          select: { id: true },
        });

        resolvedOfferId = autoOffer.id;
      }

      return tx.internship.create({
        data: {
          studentId,
          offerId: resolvedOfferId,
        },
        include: {
          offer: true,
          carriedBy: {
            include: {
              user: true,
            },
          },
        },
      });
    });
  }

  async assignTutor(id: string, tutorId: string): Promise<Internship> {
    const internship = await this.prisma.internship.findFirst({
      where: {
        studentId: id,
      },
    });

    if (!internship) {
      throw new ForbiddenException(`Cet étudiant n'a pas de stage`);
    }

    return this.prisma.internship.update({
      where: {
        id: internship.id,
      },
      data: {
        supervisorId: tutorId,
      },
      include: {
        carriedBy: {
          include: {
            user: true,
          }
        }
      }
    })
  }
}
