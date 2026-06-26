import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { StudentService } from './student.service';
import { Student } from '../../generated/prisma/client';
import { AuthGuard } from '../../auth.guard';
import { RolesGuard } from '../../roles.guard';
import { Roles } from '../../roles.decorator';

@Controller('student')
export class StudentController {
  constructor(private studentService: StudentService) {}

  /**
   * Récupérer tous les étudiants
   */
  @Get()
  findAll(): Promise<Student[]> {
    return this.studentService.findAll();
  }

  /**
   * Récupérer un étudiant par son id
   * @param id - identifiant de l'étudiant
   */
  @Get(':id')
  findOne(@Param('id') id: string): Promise<Student | null> {
    return this.studentService.findOne(id);
  }

  /**
   * Récupérer tous les étudiants encadrés par un tuteur spécifique
   * @param userId - identifiant du tuteur
   */
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['INTERNSHIP_MANAGER', 'TUTOR_TEACHER'])
  @Get('tutor/:userId')
  findAllByTutor(@Param('userId') userId: string): Promise<Student[]> {
    return this.studentService.findByTutor(userId);
  }
}
