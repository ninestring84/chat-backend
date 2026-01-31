import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config/dist/config.service';
import { JwtService } from '@nestjs/jwt';
import { AxiosError } from 'axios';
import { catchError, firstValueFrom } from 'rxjs';

import { AuthProvider } from '../../common/constants/authLabel';
import { AuthCacheKey } from '../../common/constants/cacheLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { Environment } from '../../common/validators/env.validator';
import { CacheService } from '../cache/cache.service';
import { DatabaseService } from '../database/database.service';
import { AuthService } from './auth.service';
import { LoginWithOAuthArgs } from './dtos/auth.args';
import { LoginReply } from './dtos/auth.reply';

@Injectable()
export class OAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly httpService: HttpService,
    private readonly authService: AuthService,
    private readonly database: DatabaseService,
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
  ) {}

  async #apple(
    accessToken: string,
  ): Promise<{ authId: string; email?: string; name?: string }> {
    const cashUserData = await this.cacheService.get({
      key: `${AuthCacheKey.APPLE_ID_TOKEN}${accessToken}`,
    });

    if (cashUserData) {
      return JSON.parse(cashUserData) as {
        authId: string;
        email?: string;
      };
    }

    let clientSecret = await this.cacheService.get({
      key: AuthCacheKey.APPLE_CLIENT_SECRET,
    });

    if (!clientSecret) {
      clientSecret = await this.jwtService.signAsync(
        {
          iss: this.configService.get<string>(Environment.APPLE_ISS),
          iat: Math.floor(Date.now() / 1000),
          aud: this.configService.get<string>(Environment.APPLE_AUD),
          sub: this.configService.get(Environment.APPLE_SUB),
        },
        {
          expiresIn: '180d',
          algorithm: 'ES256',
          keyid: this.configService.get(Environment.APPLE_KEY_ID),
          secret: this.configService.get(Environment.APPLE_AUTH_KEY),
        },
      );

      await this.cacheService.set({
        key: AuthCacheKey.APPLE_CLIENT_SECRET,
        value: `${clientSecret}`,
        seconds: 1000 * 60 * 60 * 24 * 179, // 6 month - 1 day
      });
    }

    const { data } = await firstValueFrom<{ data: { id_token: string } }>(
      this.httpService
        .post(
          `https://appleid.apple.com/auth/token`,
          {
            client_id: this.configService.get<string>(Environment.APPLE_SUB),
            client_secret: `${clientSecret}`,
            grant_type: 'authorization_code',
            code: accessToken,
          },
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
        )
        .pipe(
          catchError(async (error: AxiosError) => {
            await this.cacheService.del({
              key: AuthCacheKey.APPLE_CLIENT_SECRET,
            });

            console.log(error);
            throw error;
          }),
        ),
    );
    //   {
    //     "access_token": "abc5ef03507944fc0af30e86f72777dbe.0.sszs.tk9PqS3JF4X2BPU9TKS3xQ",
    //     "token_type": "Bearer",
    //     "expires_in": 3600,
    //     "refresh_token": "r3e5edb630fdf4b42abe95824414b0119.0.sszs.OpTNrZ4qtaN_qRZojTv8KQ",
    //     "id_token": "eyJraWQiOiJZdXlYb1kiLCJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJodHRwczovL2FwcGxlaWQuYXBwbGUuY29tIiwiYXVkIjoiY29tLnB1cnJzb25nLmhhcnVwZXRhcHAiLCJleHAiOjE2ODgwMTk3MjgsImlhdCI6MTY4NzkzMzMyOCwic3ViIjoiMDAwMjkyLmNhYmM2ZGFhZjBhZTQxZTE4YjVkOTE4YzExNjMzNGJlLjA0MTIiLCJub25jZSI6Ijk0ZTcyMzM2NDI5NDViNDdiYmMxNzc0NDZiMmQ4ZDEzZGU1MDkyN2FjYzQ0YWJlMjFmYTNlYzIxYmY1OGEwZTkiLCJhdF9oYXNoIjoibHpWcU1HOGhINWtIRUVFQm91NC1PdyIsImVtYWlsIjoiY3d3eHNycnM0dEBwcml2YXRlcmVsYXkuYXBwbGVpZC5jb20iLCJlbWFpbF92ZXJpZmllZCI6InRydWUiLCJpc19wcml2YXRlX2VtYWlsIjoidHJ1ZSIsImF1dGhfdGltZSI6MTY4NzkzMzMxMCwibm9uY2Vfc3VwcG9ydGVkIjp0cnVlfQ.r1nT88Jtsan2Mv_zkzUZV8BwIkxmw7nf0kLisdW6nypkI-sSFPID9vWdLLPz8KfAfqCOFFezxubIaLYyUQigyA6S96wOsOmRvc9CIl-w1rhD3SxT9i_73og51KIqEFIrCyPnM6noL3HVgRNkzI1VYv8g9IUcsbWjDFJPAjS4ZJ0dPwOuhHz0bbu1OzwIzlPPQvmU2Q1YRSabUijWAyejRzkaDtIGlsdaFZ7f15jpho_0vwzwOO6rhWBvCWLEhCGAHnqpiuMLHA-XNSKLeVMx5vrkcMGwbs6sUI-J10919IQpDpAi2nY7T7Uv9x8SmcklGOmJuQU3CVXgfMJoyCagRg"
    // }

    const decode: {
      iss: string;
      aud: string;
      exp: number;
      iat: number;
      sub: string;
      nonce: string;
      at_hash: string;
      email: string;
      email_verified: string;
      is_private_email: string;
      auth_time: number;
      nonce_supported: boolean;
    } = this.jwtService.decode(data.id_token);
    // {
    //   iss: 'https://appleid.apple.com',
    //   aud: 'com.purrsong.harupetapp',
    //   exp: 1688019728,
    //   iat: 1687933328,
    //   sub: '000292.cabc6daaf0ae41e18b5d918c116334be.0412',
    //   nonce: '94e7233642945b47bbc177446b2d8d13de50927acc44abe21fa3ec21bf58a0e9',
    //   at_hash: 'lzVqMG8hH5kHEEEBou4-Ow',
    //   email: 'cwwxsrrs4t@privaterelay.appleid.com',
    //   email_verified: 'true',
    //   is_private_email: 'true',
    //   auth_time: 1687933310,
    //   nonce_supported: true
    // }

    await this.cacheService.set({
      key: `${AuthCacheKey.APPLE_ID_TOKEN}${accessToken}`,
      value: JSON.stringify({
        authId: decode?.sub,
        email: decode?.email,
      }),
      seconds: 60 * 10, // 10 minutes
    });

    return { authId: decode?.sub, email: decode?.email };
  }

  async #line(
    accessToken: string, // * line은 id_token 임.
  ): Promise<{ authId: string; email?: string; name?: string }> {
    const { data } = await firstValueFrom<{
      data: { sub: string; email: string; name: string };
    }>(
      this.httpService
        .post(
          `https://api.line.me/oauth2/v2.1/verify`,
          {
            id_token: accessToken,
            client_id: this.configService.get<string>(
              Environment.LINE_CLIENT_ID,
            ),
          },
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        )
        .pipe(
          catchError((error: AxiosError) => {
            console.error(error?.response?.data);
            throw error;
          }),
        ),
    );

    // data {
    //   iss: 'https://access.line.me',
    //   sub: 'U47ec675876f5a2043b87d656bc041b5b',
    //   aud: '1661500636',
    //   exp: 1732609824,
    //   iat: 1732606224,
    //   nonce: 'ONK6xtYE0kStkiMSXYIYdB0NX363jTC7eEhSNjy1gKU',
    //   amr: [ 'lineautologin' ],
    //   name: '신은총',
    //   email: 'chongs02@naver.com'
    // }

    // const { data } = await firstValueFrom(
    //   this.httpService
    //     .get(
    //       `https://api.line.me/oauth2/v2.1/verify?access_token=${accessToken}`,
    //     )
    //     .pipe(
    //       catchError((error: AxiosError) => {
    //         console.error(error?.response?.data);
    //         throw new CustomError({
    //           code: customError.BAD_REQUEST.code,
    //           value: {
    //             authProvider: AuthProvider[AuthProvider.line],
    //             error: error?.response?.data,
    //           },
    //         });
    //       }),
    //     ),
    // );
    // data { client_id: '1661500636', expires_in: 2585102, scope: 'profile' }

    // if (data.client_id !== this.configService.get(Environment.LINE_CLIENT_ID)) {
    //   throw new CustomError({
    //     code: customError.BAD_REQUEST.code,
    //     value: {
    //       authProvider: AuthProvider[AuthProvider.line],
    //       clientId: data.client_id,
    //     },
    //   });
    // }

    // const { data: profile } = await firstValueFrom(
    //   this.httpService
    //     .get(`https://api.line.me/v2/profile`, {
    //       headers: { Authorization: `Bearer ${accessToken}` },
    //     })
    //     .pipe(
    //       catchError((error: AxiosError) => {
    //         console.error(error?.response?.data);
    //         throw new CustomError({
    //           code: customError.BAD_REQUEST.code,
    //           value: {
    //             authProvider: AuthProvider[AuthProvider.line],
    //             error: error?.response?.data,
    //           },
    //         });
    //       }),
    //     ),
    // );
    // profile { userId: 'U47ec675876f5a2043b87d656bc041b5b', displayName: '신은총' }

    return {
      authId: data?.sub,
      name: data?.name,
      email: data?.email,
    };
  }

  async google(
    accessToken: string,
  ): Promise<{ authId: string; email?: string; name?: string }> {
    const { data } = await firstValueFrom<{
      data: { aud: string; sub: string; email: string; name: string };
    }>(
      this.httpService
        .get(`https://oauth2.googleapis.com/tokeninfo?id_token=${accessToken}`)
        .pipe(
          catchError((error: AxiosError) => {
            console.error(error?.response?.data);

            throw error;
          }),
        ),
    );

    // data {
    //   iss: 'https://accounts.google.com',
    //   azp: '10574442701-0pmuf82qh5k4tcmapepf83799mtfr3hn.apps.googleusercontent.com',
    //   aud: '10574442701-v02cokhtsljs87mdfepqqcvulj0v44du.apps.googleusercontent.com',
    //   sub: '102073030655117293488',
    //   hd: 'purrsong.com',
    //   email: 'chongs02@purrsong.com',
    //   email_verified: 'true',
    //   at_hash: '9_23gslfX7KuiojVJvLZlw',
    //   nonce: 'Slz6Apo_0MiiEJauBIa7qebo-2waw7_7C0IZgGnL0TM',
    //   name: 'EeonChong Shin',
    //   picture: 'https://lh3.googleusercontent.com/a/AAcHTtfhcfomByVHUSLq4sfTRRftf1qIFremAUig2sVlp34J=s96-c',
    //   given_name: 'EeonChong',
    //   family_name: 'Shin',
    //   locale: 'ko',
    //   iat: '1687856984',
    //   exp: '1687860584',
    //   alg: 'RS256',
    //   kid: '99bcb069340a3f147462794dfefa75e799613634',
    //   typ: 'JWT'
    // }

    // sub	always	An identifier for the user, unique among all Google accounts and never reused. A Google account can have multiple email addresses at different points in time, but the sub value is never changed. Use sub within your application as the unique-identifier key for the user. Maximum length of 255 case-sensitive ASCII characters.
    // aud	always	The audience that this ID token is intended for. It must be one of the OAuth 2.0 client IDs of your application.

    if (data.aud !== this.configService.get(Environment.GOOGLE_CLIENT_ID)) {
      throw new Error();
    }

    return { authId: data?.sub, email: data?.email, name: data?.name };
  }

  async loginWithOAuth({
    authProvider,
    accessToken,
  }: LoginWithOAuthArgs): Promise<LoginReply> {
    const { authId, email } =
      authProvider === AuthProvider.apple
        ? await this.#apple(accessToken)
        : authProvider === AuthProvider.line
          ? await this.#line(accessToken)
          : { authId: null };

    if (!authId) {
      throw new CustomError(CustomErrorCode.INVALID_TOKEN, {
        authProvider,
        accessToken,
      });
    }

    const emailUser = await this.database.user.findFirst({
      where: {
        email,
        deleteTime: null,
      },
      select: {
        id: true,
        authId: true,
        email: true,
        nickname: true,
        authProvider: true,
        gender: true,
        signUpStage: true,
      },
    });

    if (emailUser && emailUser.authId !== authId) {
      throw new CustomError(CustomErrorCode.DUPLICATE_OAUTH_EMAIL, {
        authProvider,
        accessToken,
        email,
        authId,
      });
    }

    const user =
      emailUser ??
      (await this.database.user.create({
        data: {
          authId,
          authProvider,
          email: email ?? '',
        },
        select: {
          id: true,
          authId: true,
          email: true,
          nickname: true,
          authProvider: true,
          gender: true,
          signUpStage: true,
        },
      }));

    if (!user?.id) {
      throw new CustomError(CustomErrorCode.INVALID_USER_TOKEN, {
        authProvider,
        accessToken,
      });
    }

    const { userToken, refreshToken } = await this.authService.getUserToken({
      userId: user.id,
    });

    return {
      userToken,
      refreshToken,
      id: user.id,
      email: user?.email,
      nickname: user?.nickname,
      authProvider,
      stage: user?.signUpStage,
    };
  }

  async integrateWithOAuth({
    authProvider,
    accessToken,
  }: LoginWithOAuthArgs): Promise<boolean> {
    const { authId, email } =
      authProvider === AuthProvider.apple
        ? await this.#apple(accessToken)
        : authProvider === AuthProvider.line
          ? await this.#line(accessToken)
          : { authId: null };

    if (!authId || !email) {
      throw new CustomError(CustomErrorCode.INVALID_TOKEN, {
        authProvider,
        accessToken,
        email,
      });
    }

    const [oAuthUser, emailUser] = await Promise.all([
      this.database.user.findFirst({
        where: {
          authId,
          deleteTime: null,
        },
        select: {
          id: true,
        },
      }),

      this.database.user.findFirst({
        where: {
          email,
          deleteTime: null,
        },
        select: {
          id: true,
          authId: true,
          authProvider: true,
        },
      }),
    ]);

    if (!emailUser) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_USER, {
        authProvider,
        accessToken,
        email,
      });
    }

    await this.database.$transaction(async (tx) => {
      if (oAuthUser) {
        // 추가하려는 oAuth 계정이 이미 존재하는 경우 기존 oAuth 계정을 삭제 처리
        await tx.user.update({
          where: {
            id: oAuthUser.id,
          },
          data: {
            deleteTime: new Date(),
          },
        });
      }

      await tx.user.update({
        where: {
          id: emailUser.id,
        },
        data: {
          authId,
          authProvider,
        },
      });
    });

    return true;
  }
}
