import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ReportService } from './report.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth.guard';
import { RolesGuard } from '../roles.guard';
import { Roles } from '../roles.decorator';
import * as authGuard from '../auth.guard';
import type { Response } from 'express';
import { ReportValidationDto } from './dto/report-validation.dto';

@Controller('report')
export class ReportController {
  constructor(private reportService: ReportService) {}

  /**
   * Récupérer les rapports d'un étudiant
   * @param studentId - Identifiant de l'étudiant
   */
  @UseGuards(AuthGuard)
  @Get('student/:studentId')
  findByStudent(@Param('studentId') studentId: string) {
    return this.reportService.findByStudent(studentId);
  }

  /**
  * Récupérer un rapport
  * @param reportId - Identifiant du rapport
  * @param req - Requête authentifiée contenant les informations de l'utilisateur
  */
  @UseGuards(AuthGuard)
  @Get(':reportId')
  findOne(
    @Param('reportId') reportId: string,
    @Req() req: authGuard.AuthenticatedRequest
  ) {
    return this.reportService.findOne(reportId, req.user);
  }

  /**
   * Créér un rapport pour un étudiant donné
   * @param studentId - Identifiant de l'étudiant pour lequel le rapport doit être créé
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['INTERNSHIP_MANAGER'])
  @Post('student/:studentId')
  create(@Param('studentId') studentId: string) {
    return this.reportService.create(studentId);
  }

  /**
   * Récupérer le fichier du rapport
   * @param reportId - Identifiant du rapport
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   * @param res - Réponse pour envoyer le fichier
   */
  @Get(':reportId/file')
  @UseGuards(AuthGuard)
  findFile(
    @Param('reportId') reportId: string,
    @Req() req: authGuard.AuthenticatedRequest,
    @Res() res: Response
  ) {
    return this.reportService.findFile(reportId, req.user, res);
  }

  /**
   * Uploader le fichier de rapport
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   * @param reportId - Identifiant du rapport
   * @param file - Fichier à uploader
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['STUDENT'])
  @Put(':reportId/file')
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(
    @Req() req: authGuard.AuthenticatedRequest,
    @Param('reportId') reportId: string,
    @UploadedFile() file: Express.Multer.File
  ) {
    return this.reportService.saveFile(req.user.id,reportId, file);
  }

  /**
   * Valider ou rejeter un rapport
   * @param reportId - Identifiant du rapport
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   * @param reportValidationDto - Données de validation du rapport
   */
  @Patch(':reportId/validation')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['TUTOR_TEACHER', 'INTERNSHIP_MANAGER'])
  validate(
    @Param('reportId') reportId: string,
    @Req() req: authGuard.AuthenticatedRequest,
    @Body() reportValidationDto: ReportValidationDto
  ) {
    return this.reportService.validate(reportId, reportValidationDto, req.user.id, req.user.role);
  }
}
