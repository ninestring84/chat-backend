import { ValidationPipeOptions } from '@nestjs/common';

export const validationOption: ValidationPipeOptions = {
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
};
