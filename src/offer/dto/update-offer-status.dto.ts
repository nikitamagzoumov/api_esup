import { IsEnum, IsNotEmpty } from 'class-validator';
import { OfferStatus } from '../../generated/prisma/enums';

export class UpdateOfferStatusDto {
  /**
   * Nouveau statut de l'offre
   */
  @IsEnum(OfferStatus)
  @IsNotEmpty()
  status: OfferStatus;
}
