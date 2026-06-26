import {
  Body,
  Controller, Get, Param, Post, Req, UseGuards,
} from '@nestjs/common';
import { CommentService } from './comment.service';
import { AuthGuard } from '../../auth.guard';
import * as authGuard from '../../auth.guard';
import { CreateCommentDto } from './dto/create-comment.dto';

@Controller('comment')
export class CommentController {
  constructor(private commentService: CommentService) {}

  /**
   * Récupère tous les commentaires d'un rapport
   * @param reportId - Identifiant du rapport
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   */
  @UseGuards(AuthGuard)
  @Get('report/:reportId')
  findAllByReport(
    @Param('reportId') reportId: string,
    @Req() req: authGuard.AuthenticatedRequest
  ) {
    return this.commentService.findAllByReport(reportId, req.user);
  }

  /**
   * Créé un commentaire pour un rapport donné
   * @param reportId - Identifiant du rapport
   * @param createCommentDto - Données de création du commentaire
   * @param req - Requête authentifiée contenant les informations de l'utilisateur
   */
  @UseGuards(AuthGuard)
  @Post('report/:reportId')
  create(
    @Param('reportId') reportId: string,
    @Body() createCommentDto: CreateCommentDto,
    @Req() req: authGuard.AuthenticatedRequest
  ) {
    return this.commentService.create(reportId, createCommentDto, req.user.id, req.user.role);
  }
}
