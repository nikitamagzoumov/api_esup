import { IsEnum, IsNotEmpty } from 'class-validator';
import { ReportStatus } from '../../generated/prisma/enums';

export class ReportValidationDto {
  /**
   * Validation ou rejet du rapport
   */
  @IsEnum(ReportStatus)
  @IsNotEmpty()
  status: ReportStatus;
}
