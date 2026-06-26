import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { Student } from '../../generated/prisma/client';

@Injectable()
export class StudentService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<Student[]> {
    return this.prisma.student.findMany({
      include: {
        user: true
      }
    });
  }

  async findOne(id: string): Promise<Student | null> {
    return this.prisma.student.findUnique({
      where: {
        id: id,
      },
      include: {
        user: true,
        reports: true,
        internship: {
          include: {
            supervisor: true
          }
        }
      }
    });
  }

  async findByTutor(userId: string): Promise<Student[]> {
    return this.prisma.student.findMany({
      where: {
        internship: {
          supervisorId: userId
        }
      },
      include: {
        user: true,
        reports: {
          where: {
            deadline: { gt: new Date() },
          },
          orderBy: {
            deadline: 'asc',
          },
          take: 1,
        }
      }
    });
  }
}
