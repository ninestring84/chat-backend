import { SetMetadata } from '@nestjs/common';
import { MetadataKey } from '../constants/authLabel';

export const NoAuth = () => SetMetadata(MetadataKey.NO_AUTH_KEY, true);
