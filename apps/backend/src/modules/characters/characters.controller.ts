import { Controller } from '@nestjs/common';
import { CharactersService } from './characters.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('characters')
@ApiBearerAuth()
@Controller('characters')
export class CharactersController {
  constructor(private readonly charactersService: CharactersService) {}
}
