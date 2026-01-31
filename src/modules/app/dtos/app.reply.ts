import { ApiProperty } from '@nestjs/swagger';

export class LogHealthCheckReply {
  @ApiProperty()
  cpu: string;

  @ApiProperty()
  osTotalMem: string;

  @ApiProperty()
  osFreeMem: string;

  @ApiProperty()
  residentSetSize: string;

  @ApiProperty()
  heapTotal: string;

  @ApiProperty()
  heapUsed: string;

  @ApiProperty()
  external: string;
}
