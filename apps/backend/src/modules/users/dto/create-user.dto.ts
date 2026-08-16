import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  pseudo: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsUrl()
  @IsOptional()
  avatarUrl?: string;
}
