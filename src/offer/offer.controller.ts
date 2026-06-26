import {
  Body,
  Controller, Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Offer, Role } from '../generated/prisma/client';
import { OfferService } from './offer.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { AuthGuard } from '../auth.guard';
import * as authGuard from '../auth.guard';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { UpdateOfferStatusDto } from './dto/update-offer-status.dto';
import { Roles } from '../roles.decorator';
import { RolesGuard } from '../roles.guard';

@Controller('offer')
export class OfferController {
  constructor(private offerService: OfferService) {}

  /**
   * Récupérer toutes les offres
   */
  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles([Role.STUDENT, Role.INTERNSHIP_MANAGER])
  findAll(@Req() req: authGuard.AuthenticatedRequest): Promise<Offer[]> {
    return this.offerService.findAll(req.user.role);
  }

  /**
   * Récupérer une offre
   * @param id - Identifiant de l'offre
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles([Role.STUDENT, Role.INTERNSHIP_MANAGER])
  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Req() req: authGuard.AuthenticatedRequest
  ): Promise<Offer | null> {
    return this.offerService.findOne(id, req.user.role);
  }

  /**
   * Créer une nouvelle offre
   * @param createOfferDto - Données de création de l'offre
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles([Role.STUDENT, Role.INTERNSHIP_MANAGER])
  @Post()
  create(
    @Body() createOfferDto: CreateOfferDto,
    @Req() req: authGuard.AuthenticatedRequest,
  ) {
    return this.offerService.create(createOfferDto, req.user.id, req.user.role);
  }

  /**
   * Modifier les informations d'une offre
   * @param updateOfferDto - Données de mise à jour de l'offre
   * @param id - Identifiant de l'offre à modifier
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles([Role.INTERNSHIP_MANAGER])
  @Patch(':id')
  update(@Body() updateOfferDto: UpdateOfferDto, @Param('id') id: string) {
    return this.offerService.update(id, updateOfferDto);
  }

  /**
   * Modifier le statut d'une offre
   * @param updateOfferStatusDto - Données de mise à jour du statut de l'offre
   * @param id - Identifiant de l'offre à modifier
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles([Role.INTERNSHIP_MANAGER])
  @Patch('status/:id')
  updateStatus(@Body() updateOfferStatusDto: UpdateOfferStatusDto, @Param('id') id: string) {
    return this.offerService.updateStatus(id, updateOfferStatusDto);
  }

  /**
   * Supprimer une offre
   * @param id - Identifiant de l'offre à supprimer
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles([Role.INTERNSHIP_MANAGER])
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.offerService.delete(id);
  }
}
