import {
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class CreateCommentDto {
  /**
   * Contenu du commentaire
   * @example Ce rapport est très bien rédigé, il manque juste quelques détails sur la partie technique.
   */
  @IsString()
  @IsNotEmpty()
  text: string;
}
