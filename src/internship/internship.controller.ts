import { Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { Internship } from '../generated/prisma/client';
import { InternshipService } from './internship.service';
import { Roles } from '../roles.decorator';
import { AuthGuard } from '../auth.guard';
import { RolesGuard } from '../roles.guard';

@Controller('internship')
export class InternshipController {
  constructor(private internshipService: InternshipService) {}

  @Get()
  findAll(): Promise<Internship[]> {
    return this.internshipService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Internship | null> {
    return this.internshipService.findOne(id);
  }

  /**
   * Créer un stage pour un étudiant
   * @param studentId - identifiant de l'étudiant
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['INTERNSHIP_MANAGER'])
  @Post('student/:studentId')
  createWithAutoOffer(@Param('studentId') studentId: string): Promise<Internship> {
    return this.internshipService.create(studentId); // offerId optionnel dans le service
  }

  /**
   * Créer un stage pour un étudiant avec une offre associée
   * @param studentId - identifiant de l'étudiant
   * @param offerId - identifiant de l'offre associée
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['INTERNSHIP_MANAGER'])
  @Post('student/:studentId/offer/:offerId')
  create(
    @Param('studentId') studentId: string,
    @Param('offerId') offerId: string
  ): Promise<Internship> {
    return this.internshipService.create(studentId, offerId);
  }

  /**
   * Assigner un tuteur à un étudiant
   * @param studentId - identifiant de l'étudiant
   * @param tutorId - identifiant du tuteur à assigner
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['INTERNSHIP_MANAGER'])
  @Put('student/:studentId/tutor/:tutorId')
  assignTutor(
    @Param('studentId') studentId: string,
    @Param('tutorId') tutorId: string
  ): Promise<Internship> {
    return this.internshipService.assignTutor(studentId, tutorId);
  }
}
