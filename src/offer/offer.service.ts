import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Offer, OfferStatus, Role } from '../generated/prisma/client';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { UpdateOfferStatusDto } from './dto/update-offer-status.dto';
import { PrismaClientKnownRequestError } from '../generated/prisma/internal/prismaNamespace';

@Injectable()
export class OfferService {
  constructor(private prisma: PrismaService) {}

  async findAll(userRole: string): Promise<Offer[]> {
    try {
      const filter = userRole === 'STUDENT' ? { status: OfferStatus.AVAILABLE } : {};

      return await this.prisma.offer.findMany(
        {
          where: filter,
        }
      );
    } catch {
      throw new InternalServerErrorException(
        'Impossible de récupérer les offres',
      );
    }
  }

  async findOne(id: string, userRole: string): Promise<Offer | null> {
    try {
      const offer: Offer | null = await this.prisma.offer.findUnique({
        where: {
          id: id,
        },
      });

      if (!offer) {
        throw new NotFoundException('Offre non trouvée');
      }

      if (userRole === 'STUDENT' && offer.status !== OfferStatus.AVAILABLE) {
        throw new ForbiddenException('Vous n\'avez pas accès à cette offre');
      }

      return offer;
    } catch(error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Impossible de récupérer l\'offre',
      );
    }
  }

  async create(createOfferDto: CreateOfferDto, userId: string, userRole: string) {
    try {
      const status = userRole === Role.INTERNSHIP_MANAGER ? OfferStatus.AVAILABLE : OfferStatus.WAITING;

      return await this.prisma.offer.create({
        data: {
          url: createOfferDto.url,
          title: createOfferDto.title,
          description: createOfferDto.description,
          company: createOfferDto.company,
          status: status,
          address: createOfferDto.address,
          filledBy: {
            connect: {
              id: userId,
            },
          },
          country: createOfferDto.country,
        },
      });
    } catch {
      throw new InternalServerErrorException("Impossible de créer l'offre");
    }
  }

  async update(offerId: string, updateOfferDto: UpdateOfferDto) {
    try {
      return await this.prisma.offer.update({
        where: {
          id: offerId
        },
        data: {
          url: updateOfferDto.url,
          title: updateOfferDto.title,
          description: updateOfferDto.description,
          company: updateOfferDto.company,
          address: updateOfferDto.address,
          country: updateOfferDto.country,
        },
      });
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Offre non trouvée');
      }
      throw new InternalServerErrorException("Impossible de modifier l'offre");
    }
  }

  async updateStatus(offerId: string, updateOfferStatusDto: UpdateOfferStatusDto) {
    try {
      return await this.prisma.offer.update({
        where: {
          id: offerId,
        },
        data: {
          status: updateOfferStatusDto.status
        },
      });
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Offre non trouvée');
      }
      throw new InternalServerErrorException("Impossible de modifier le statut de l'offre");
    }
  }

  async delete(offerId: string) {
    try {
      const deleteApplications = this.prisma.application.deleteMany({
        where: {
          offerId: offerId,
        },
      });

      const deleteOffer = this.prisma.offer.delete({
        where: {
          id: offerId,
        },
      });

      return await this.prisma.$transaction([deleteApplications, deleteOffer]);
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError) {
        if (error.code === 'P2025') throw new NotFoundException('Offre non trouvée');
        if (error.code === 'P2003') throw new ConflictException('Suppression impossible : un stage est associé à cette offre.');
      }
      throw new InternalServerErrorException("Impossible de supprimer l'offre"+error);
    }
  }
}
