import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const User = createParamDecorator<keyof Fastify.CurrentUser>(
  (data, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Fastify.Request>();
    const user = request.user;

    return data ? user?.[data] : user;
  },
);
