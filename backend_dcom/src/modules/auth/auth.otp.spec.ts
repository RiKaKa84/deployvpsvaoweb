import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { OTP } from '../otp/enums/otp.enum';

jest.mock('bcrypt', () => ({ hash: jest.fn(), compare: jest.fn() }));
jest.mock('src/common/logger/app-logger.service', () => ({
  AppLogger: { write: jest.fn(), audit: jest.fn() },
}));

function setup(opts: { sendFails?: boolean } = {}) {
  const otpDoc = { _id: 'otp1', otp: '654321' };
  const otpService: any = {
    ttlSeconds: 300,
    resendSeconds: 60,
    issue: jest.fn().mockResolvedValue(otpDoc),
    invalidate: jest.fn().mockResolvedValue(undefined),
    verify: jest.fn().mockResolvedValue(otpDoc),
  };
  const mailService: any = {
    sendOtpMail: opts.sendFails
      ? jest.fn().mockRejectedValue(new ServiceUnavailableException('smtp down'))
      : jest.fn().mockResolvedValue({ accepted: ['x'] }),
  };
  const userService: any = {
    findUserByEmail: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockImplementation(async (u: any) => ({ _id: 'u1', ...u })),
  };
  const svc = new AuthService(
    {} as any, userService, {} as any, {} as any, {} as any, mailService, otpService, {} as any,
  );
  return { svc, otpService, mailService, userService };
}

describe('AuthService — luồng OTP', () => {
  const OLD = { ...process.env };
  afterEach(() => { process.env = { ...OLD }; });

  it('sendMailOtp KHÔNG trả mã OTP về client', async () => {
    const { svc } = setup();
    const res: any = await svc.sendMailOtp({ email: 'A@Gmail.com', type: OTP.SIGNUP });
    expect(JSON.stringify(res)).not.toContain('654321');
    expect(res.data).toMatchObject({ email: 'a@gmail.com', expiresInSeconds: 300, resendAfterSeconds: 60 });
  });

  it('gửi email lỗi → huỷ mã vừa tạo và báo lỗi thật cho client', async () => {
    const { svc, otpService } = setup({ sendFails: true });
    await expect(svc.sendMailOtp({ email: 'a@gmail.com', type: OTP.SIGNUP })).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(otpService.invalidate).toHaveBeenCalledWith('otp1');
  });

  it('đăng ký với email đã tồn tại → không gửi OTP', async () => {
    const { svc, userService, mailService } = setup();
    userService.findUserByEmail.mockResolvedValue({ _id: 'x' });
    await expect(svc.sendMailOtp({ email: 'a@gmail.com', type: OTP.SIGNUP })).rejects.toBeInstanceOf(BadRequestException);
    expect(mailService.sendOtpMail).not.toHaveBeenCalled();
  });

  it('quên mật khẩu với email không tồn tại → từ chối', async () => {
    const { svc, mailService } = setup();
    await expect(svc.sendMailOtp({ email: 'a@gmail.com', type: OTP.FORGOT })).rejects.toBeInstanceOf(BadRequestException);
    expect(mailService.sendOtpMail).not.toHaveBeenCalled();
  });

  it('signup thiếu OTP → bị chặn ở server', async () => {
    const { svc, userService } = setup();
    await expect(svc.signup({ email: 'a@gmail.com', password: 'Aa1@aaaa' } as any)).rejects.toThrow(/OTP/);
    expect(userService.create).not.toHaveBeenCalled();
  });

  it('signup có OTP đúng → tạo tài khoản và huỷ mã (dùng 1 lần), không lưu trường otp vào user', async () => {
    const { svc, otpService, userService } = setup();
    await svc.signup({ email: 'a@gmail.com', password: 'Aa1@aaaa', otp: '654321' } as any);
    expect(otpService.verify).toHaveBeenCalledWith({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: '654321' }, true);
    expect(userService.create.mock.calls[0][0]).not.toHaveProperty('otp');
  });

  it('signup OTP sai → ném lỗi, không tạo tài khoản', async () => {
    const { svc, otpService, userService } = setup();
    otpService.verify.mockRejectedValue(new BadRequestException('Mã OTP không đúng'));
    await expect(svc.signup({ email: 'a@gmail.com', password: 'x', otp: '000000' } as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(userService.create).not.toHaveBeenCalled();
  });

  it('PROVISION_KEY đúng → tạo tài khoản demo không cần OTP; sai khoá → vẫn cần OTP', async () => {
    process.env.PROVISION_KEY = 'secret-key-123';
    const a = setup();
    await a.svc.signup({ email: 'demo@dcomm.vn', password: 'x' } as any, {}, 'secret-key-123');
    expect(a.userService.create).toHaveBeenCalled();
    const b = setup();
    await expect(b.svc.signup({ email: 'demo@dcomm.vn', password: 'x' } as any, {}, 'sai-khoa')).rejects.toBeInstanceOf(BadRequestException);
    const c = setup();
    process.env.PROVISION_KEY = '';
    await expect(c.svc.signup({ email: 'demo@dcomm.vn', password: 'x' } as any, {}, '')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('REQUIRE_SIGNUP_OTP=false → cho đăng ký không cần OTP (chỉ dùng khi thử cục bộ)', async () => {
    process.env.REQUIRE_SIGNUP_OTP = 'false';
    const { svc, userService } = setup();
    await svc.signup({ email: 'a@gmail.com', password: 'x' } as any);
    expect(userService.create).toHaveBeenCalled();
  });
});
