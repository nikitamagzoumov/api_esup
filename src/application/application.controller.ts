import { Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Application } from '../generated/prisma/client';
import { ApplicationService } from './application.service';
import * as authGuard from '../auth.guard';
import { AuthGuard } from '../auth.guard';
import { Roles } from '../roles.decorator';

@Controller('application')
export class ApplicationController {
  constructor(private applicationService: ApplicationService) {}

  /**
   * Récupérer toutes les candidatures d'un étudiant
   * @param studentId - Identifiant de l'étudiant
   */
  @UseGuards(AuthGuard)
  @Roles(['INTERNSHIP_MANAGER, STUDENT'])
  @Get('student/:studentId')
  findAllOfStudent(@Param('studentId') studentId: string): Promise<Application[]> {
    return this.applicationService.findAllOfStudent(studentId);
  }

  /**
   * Récupérer toutes les candidatures à une offre
   * @param offerId - Identifiant de l'offre
   */
  @UseGuards(AuthGuard)
  @Roles(['INTERNSHIP_MANAGER'])
  @Get('offer/:offerId')
  findAllOfOffer(@Param('offerId') offerId: string): Promise<Application[]> {
    return this.applicationService.findAllOfOffer(offerId);
  }

  /**
   * Récupérer une candidature
   * @param id - Identifiant de la candidature
   */
  @Get(':id')
  findOne(@Param('id') id: string): Promise<Application | null> {
    return this.applicationService.findOne(id);
  }

  /**
   * Créer une candidature
   * @param offerId - Identifiant de l'offre
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   */
  @UseGuards(AuthGuard)
  @Roles(['STUDENT'])
  @Post(':offerId')
  create(
    @Param('offerId') offerId: string,
    @Req() req: authGuard.AuthenticatedRequest,
  ) {
    return this.applicationService.create(offerId, req.user.id);
  }

  /**
   * Supprimer une candidature
   * @param id - Identifiant de la candidature
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   */
  @UseGuards(AuthGuard)
  @Roles(['STUDENT'])
  @Delete(':id')
  delete(
    @Param('id') id: string,
    @Req() req: authGuard.AuthenticatedRequest,
  ) {
    return this.applicationService.delete(id, req.user.id);
  }
}
