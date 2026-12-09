import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { IUserJWT } from '../interfaces/user-jwt.interface';
import { UsersService } from 'src/modules/users/users.service';
import { RoleService } from 'src/modules/role/role.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly userService: UsersService,
    private readonly roleService: RoleService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
      passReqToCallback: true,
    });
  }

  async validate(req: any, payload: IUserJWT) {
    const userFound = await this.userService.findUserById(payload._id);
    if (!userFound || !userFound._id) {
      throw new UnauthorizedException('UNAUTHORIZED');
    }
    // Tài khoản bị admin khóa (role BANNED) không được gọi API
    if (await this.roleService.isBanned(String(payload._id))) {
      throw new ForbiddenException('Tài khoản đã bị khóa.');
    }
    return {
      _id: payload._id,
      email: payload.email,
      username: payload.username,
    };
  }
}
