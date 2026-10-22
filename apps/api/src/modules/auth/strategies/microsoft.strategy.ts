import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-microsoft';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MicrosoftStrategy extends PassportStrategy(Strategy, 'microsoft') {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.get('MICROSOFT_CLIENT_ID') || 'not-configured',
      clientSecret: configService.get('MICROSOFT_CLIENT_SECRET') || 'not-configured',
      callbackURL: configService.get(
        'MICROSOFT_CALLBACK_URL',
        'http://localhost:3001/api/auth/microsoft/callback',
      ),
      scope: ['openid', 'email', 'profile'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: (err?: any, user?: any) => void,
  ): Promise<any> {
    const user = {
      id: profile.id,
      email: profile.emails?.[0]?.value,
      displayName: profile.displayName,
    };
    done(null, user);
  }
}
