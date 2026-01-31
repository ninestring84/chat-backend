import { ConfigModule, ConfigService } from '@nestjs/config';
import { HeaderResolver, I18nAsyncOptions } from 'nestjs-i18n';
import { join } from 'path';

import { Language } from '../constants/appLabel';
import { Environment, NodeEnvironment } from '../validators/env.validator';

export const i18nModuleOption: I18nAsyncOptions = {
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => ({
    fallbackLanguage: Language[Language.en],
    loaderOptions: {
      path: join(__dirname, '../../localization/i18n/'),
      watch:
        configService.get(Environment.NODE_ENV) === NodeEnvironment.LOCAL
          ? true
          : false,
    },
    typesOutputPath:
      configService.get(Environment.NODE_ENV) === NodeEnvironment.LOCAL
        ? join(
            __dirname,
            '../../../src/localization/generated/i18n.generated.ts',
          )
        : undefined,
  }),
  resolvers: [new HeaderResolver(['x-language', 'X-Language'])],
};
