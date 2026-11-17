import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class SearchUsersQueryDto {
  @ApiProperty({
    example: 'bru',
    description: 'Recherche partielle (insensible à la casse) sur le pseudo',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  pseudo: string;
}
