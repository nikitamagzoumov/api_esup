import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { PrismaService } from '../prisma.service';
import { StudentModule } from './student/student.module';

@Module({
  providers: [UserService, PrismaService],
  controllers: [UserController],
  imports: [StudentModule],
})
export class UserModule {}
