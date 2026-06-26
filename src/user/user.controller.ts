import { Controller, Get, Param } from '@nestjs/common';
import { User } from '../generated/prisma/client';
import { UserService } from './user.service';

@Controller('user')
export class UserController {
  constructor(private userService: UserService) {}

  @Get()
  findAll(): Promise<User[]> {
    return this.userService.findAll();
  }

  @Get(':id')
  findById(@Param('id') id: string): Promise<User | null> {
    return this.userService.findById(id);
  }

  @Get('cas/:id')
  findByCasId(@Param('id') casId: string): Promise<User | null> {
    return this.userService.findByCasId(casId);
  }
}
