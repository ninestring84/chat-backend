import { Expose, plainToInstance } from 'class-transformer';
import { IsEnum, IsNumber, IsString, validateSync } from 'class-validator';

export enum NodeEnvironment {
  LOCAL = 'LOCAL',
  DEVELOPMENT = 'DEVELOPMENT',
  PRODUCTION = 'PRODUCTION',
}

/**
 * env 추가시 Environment enum 과 EnvironmentVariable class 에 항목 추가
 */
export enum Environment {
  NODE_ENV = 'NODE_ENV',
  PORT = 'PORT',
  API_DOMAIN = 'API_DOMAIN',
  DATABASE_URL = 'DATABASE_URL',
  REDIS_HOST = 'REDIS_HOST',
  REDIS_PORT = 'REDIS_PORT',
  REDIS_PASSWORD = 'REDIS_PASSWORD',
  MAILER_USER = 'MAILER_USER',
  MAILER_PASSWORD = 'MAILER_PASSWORD',
  JWT_TOKEN = 'JWT_TOKEN',
  JWT_TOKEN_EXPIRATION = 'JWT_TOKEN_EXPIRATION',
  JWT_REFRESH_TOKEN = 'JWT_REFRESH_TOKEN',
  JWT_REFRESH_TOKEN_EXPIRATION = 'JWT_REFRESH_TOKEN_EXPIRATION',
  APPLE_AUTH_KEY = 'APPLE_AUTH_KEY',
  APPLE_ISS = 'APPLE_ISS',
  APPLE_AUD = 'APPLE_AUD',
  APPLE_SUB = 'APPLE_SUB',
  APPLE_KEY_ID = 'APPLE_KEY_ID',
  GOOGLE_CLIENT_ID = 'GOOGLE_CLIENT_ID',
  LINE_CLIENT_ID = 'LINE_CLIENT_ID',
  S3_ACCESS_KEY_ID = 'S3_ACCESS_KEY_ID',
  S3_SECRET_ACCESS_KEY = 'S3_SECRET_ACCESS_KEY',
  S3_REGION = 'S3_REGION',
  S3_IMAGE_BUCKET = 'S3_IMAGE_BUCKET',
  FIREBASE_PROJECT_ID = 'FIREBASE_PROJECT_ID',
  FIREBASE_CLIENT_EMAIL = 'FIREBASE_CLIENT_EMAIL',
  FIREBASE_PRIVATE_KEY = 'FIREBASE_PRIVATE_KEY',
}

class EnvironmentVariables {
  @Expose()
  @IsEnum(NodeEnvironment)
  [Environment.NODE_ENV]: NodeEnvironment;

  @Expose()
  @IsNumber()
  [Environment.PORT]: number;

  @Expose()
  @IsString()
  [Environment.API_DOMAIN]: string;

  @Expose()
  @IsString()
  [Environment.DATABASE_URL]: string;

  @Expose()
  @IsString()
  [Environment.REDIS_HOST]: string;

  @Expose()
  @IsNumber()
  [Environment.REDIS_PORT]: number;

  @Expose()
  @IsString()
  [Environment.REDIS_PASSWORD]: string;

  @Expose()
  @IsString()
  [Environment.MAILER_USER]: string;

  @Expose()
  @IsString()
  [Environment.MAILER_PASSWORD]: string;

  @Expose()
  @IsString()
  [Environment.JWT_TOKEN]: string;

  @Expose()
  @IsString()
  [Environment.JWT_TOKEN_EXPIRATION]: string;

  @Expose()
  @IsString()
  [Environment.JWT_REFRESH_TOKEN]: string;

  @Expose()
  @IsString()
  [Environment.JWT_REFRESH_TOKEN_EXPIRATION]: string;

  @Expose()
  @IsString()
  [Environment.APPLE_AUTH_KEY]: string;

  @Expose()
  @IsString()
  [Environment.APPLE_ISS]: string;

  @Expose()
  @IsString()
  [Environment.APPLE_AUD]: string;

  @Expose()
  @IsString()
  [Environment.APPLE_SUB]: string;

  @Expose()
  @IsString()
  [Environment.APPLE_KEY_ID]: string;

  @Expose()
  @IsString()
  [Environment.GOOGLE_CLIENT_ID]: string;

  @Expose()
  @IsString()
  [Environment.LINE_CLIENT_ID]: string;

  @Expose()
  @IsString()
  [Environment.S3_ACCESS_KEY_ID]: string;

  @Expose()
  @IsString()
  [Environment.S3_SECRET_ACCESS_KEY]: string;

  @Expose()
  @IsString()
  [Environment.S3_REGION]: string;

  @Expose()
  @IsString()
  [Environment.S3_IMAGE_BUCKET]: string;

  @Expose()
  @IsString()
  [Environment.FIREBASE_PROJECT_ID]: string;

  @Expose()
  @IsString()
  [Environment.FIREBASE_CLIENT_EMAIL]: string;

  @Expose()
  @IsString()
  [Environment.FIREBASE_PRIVATE_KEY]: string;
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    excludeExtraneousValues: true,
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }

  return validatedConfig;
}
