import {
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateOfferDto {
  /**
   * URL de l'offre de stage
   * @example https://example.com/offre-dev-fullstack
   */
  @IsString()
  @IsNotEmpty()
  url: string;

  /**
   * Titre de l'offre de stage
   * @example Développeur Full Stack
   */
  @IsString()
  @IsNotEmpty()
  title: string;

  /**
   * Description de l'offre de stage
   * @example Stage de 3 mois sur une application web en React et NestJS.
   */
  @IsOptional()
  @IsString()
  description: string;

  /**
   * Nom de l'entreprise proposant le stage
   * @example Google
   */
  @IsOptional()
  @IsString()
  company: string;

  /**
   * Adresse de l'entreprise proposant le stage
   * @example 8 avenue de la Forêt Noire
   */
  @IsOptional()
  @IsString()
  address: string;

  /**
   * Pays de l'entreprise proposant le stage
   * @example France
   */
  @IsOptional()
  @IsString()
  country: string;
}
