import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsInt } from 'class-validator';

export class SearchingIdsArgs {
  @ApiProperty({
    type: Number,
    isArray: true,
    default: [1],
    description: 'searching ids',
  })
  @IsInt({ each: true })
  @IsArray()
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map(Number) : [Number(value)],
  )
  searchingIds: number[];
}

export class SearchingIdArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'searching id',
  })
  @IsInt()
  @Transform(({ value }) => Number(value))
  searchingId: number;
}
