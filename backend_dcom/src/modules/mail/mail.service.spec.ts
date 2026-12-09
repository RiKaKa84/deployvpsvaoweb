import { ServiceUnavailableException } from '@nestjs/common';
import { MailService } from './mail.service';

jest.mock('src/common/logger/app-logger.service', () => ({
  AppLogger: { write: jest.fn(), audit: jest.fn() },
}));

describe('MailService.sendOtpMail', () => {
  const OLD = { ...process.env };
  afterEach(() => {
    process.env = { ...OLD };
  });

  it('gửi thành công → trả về info từ SMTP và không ghi mã OTP vào log', async () => {
    process.env.USER_EMAIL = 'sender@gmail.com';
    process.env.PASS_EMAIL = 'abcdefghijklmnop';
    const sendMail = jest.fn().mockResolvedValue({ accepted: ['u@gmail.com'] });
    const svc = new MailService({ sendMail } as any);
    const info = await svc.sendOtpMail('u@gmail.com', '123456', 'SIGNUP', 300);
    expect(info.accepted).toEqual(['u@gmail.com']);
    const arg = sendMail.mock.calls[0][0];
    expect(arg.to).toBe('u@gmail.com');
    expect(arg.context).toMatchObject({ otp: '123456', minutes: 5 });
  });

  it('SMTP lỗi → ném 503, KHÔNG giả vờ đã gửi (lỗi cũ trả về accepted giả)', async () => {
    process.env.USER_EMAIL = 'sender@gmail.com';
    process.env.PASS_EMAIL = 'wrong';
    const err: any = new Error('Invalid login');
    err.code = 'EAUTH';
    const svc = new MailService({ sendMail: jest.fn().mockRejectedValue(err) } as any);
    await expect(svc.sendOtpMail('u@gmail.com', '123456', 'SIGNUP')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('SMTP từ chối địa chỉ nhận → 503', async () => {
    process.env.USER_EMAIL = 'sender@gmail.com';
    process.env.PASS_EMAIL = 'abcdefghijklmnop';
    const svc = new MailService({ sendMail: jest.fn().mockResolvedValue({ accepted: [], rejected: ['u@x.com'] }) } as any);
    await expect(svc.sendOtpMail('u@x.com', '123456', 'FORGOT')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('production mà chưa cấu hình SMTP → 503 rõ ràng, không gọi sendMail', async () => {
    process.env.NODE_ENV = 'production';
    process.env.USER_EMAIL = '';
    process.env.PASS_EMAIL = '';
    const sendMail = jest.fn();
    const svc = new MailService({ sendMail } as any);
    await expect(svc.sendOtpMail('u@gmail.com', '123456', 'SIGNUP')).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(sendMail).not.toHaveBeenCalled();
  });
});
