import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MinLength,
} from 'class-validator';

export class UpdateUserDto {
  @IsEmail()
  @IsNotEmpty()
  @IsOptional()
  email?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @IsOptional()
  pseudo?: string;

  @IsString()
  @MinLength(8)
  @IsOptional()
  password?: string;

  @IsUrl()
  @IsOptional()
  avatarUrl?: string;
}
