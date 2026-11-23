import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MinLength,
} from 'class-validator';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'alice@rollin.paris' })
  @IsEmail()
  @IsNotEmpty()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: 'Alice', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @IsOptional()
  pseudo?: string;

  @ApiPropertyOptional({ example: 'NouveauMotDePasse123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @IsOptional()
  password?: string;

  @ApiPropertyOptional({
    example: 'AncienMotDePasse123',
    description: "Obligatoire pour changer l'email ou le mot de passe",
  })
  @IsString()
  @IsOptional()
  currentPassword?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  @IsUrl()
  @IsOptional()
  avatarUrl?: string;
}
