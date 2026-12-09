import { BadRequestException, HttpException } from '@nestjs/common';
import { OtpService } from './otp.service';
import { OTP } from './enums/otp.enum';

/** Model Mongoose giả (in-memory) — đủ các hàm OtpService dùng */
function fakeModel() {
  const docs: any[] = [];
  let seq = 0;
  const match = (d: any, q: any) =>
    Object.entries(q).every(([k, v]) => (k === '_id' ? d._id === v : d[k] === v));
  const chain = (list: any[]) => {
    const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt);
    const first = sorted[0] ?? null;
    const p: any = Promise.resolve(first);
    p.sort = () => ({ lean: () => Promise.resolve(first), then: (r: any) => Promise.resolve(first).then(r) });
    p.lean = () => Promise.resolve(first);
    return p;
  };
  const model: any = {
    docs,
    findOne: (q: any) => chain(docs.filter((d) => match(d, q))),
    updateMany: async (q: any, u: any) => docs.filter((d) => match(d, q)).forEach((d) => Object.assign(d, u)),
    updateOne: async (q: any, u: any) => {
      const d = docs.find((x) => match(x, q));
      if (d) Object.assign(d, u);
    },
    findOneAndUpdate: async (q: any, u: any) => {
      const d = docs.find((x) => match(x, q));
      if (!d) return null;
      if (u.$inc) for (const [k, v] of Object.entries(u.$inc)) d[k] = (d[k] || 0) + (v as number);
      else Object.assign(d, u);
      return d;
    },
    create: async (data: any) => {
      const d = { _id: `id${++seq}`, isDeleted: false, createdAt: Date.now() + seq, ...data };
      docs.push(d);
      return d;
    },
  };
  return model;
}

describe('OtpService', () => {
  let model: any;
  let svc: OtpService;
  beforeEach(() => {
    process.env.OTP_RESEND_SECONDS = '60';
    process.env.OTP_MAX_ATTEMPTS = '3';
    process.env.OTP_TTL_SECONDS = '300';
    model = fakeModel();
    svc = new OtpService(model);
  });

  it('sinh mã gồm đúng 6 chữ số', () => {
    for (let i = 0; i < 200; i++) expect(svc.randomOtp()).toMatch(/^\d{6}$/);
  });

  it('chặn xin mã lại trong thời gian chờ nhưng KHÔNG ảnh hưởng email khác', async () => {
    await svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP });
    await expect(svc.issue({ email: 'A@gmail.com ', type: OTP.SIGNUP })).rejects.toBeInstanceOf(HttpException);
    // Lỗi cũ: người đăng ký thứ 2 bị chặn bởi mã của người thứ 1
    await expect(svc.issue({ email: 'b@gmail.com', type: OTP.SIGNUP })).resolves.toBeDefined();
  });

  it('xin mã mới sau thời gian chờ sẽ huỷ mã cũ', async () => {
    const first = await svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP });
    (first as any).createdAt = Date.now() - 61_000;
    const second = await svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP });
    expect((first as any).isDeleted).toBe(true);
    expect((second as any).isDeleted).toBe(false);
  });

  it('nhập đúng thì qua; consume=true chỉ dùng được 1 lần', async () => {
    const d: any = await svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP });
    await expect(svc.verify({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: d.otp }, false)).resolves.toBeDefined();
    await expect(svc.verify({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: d.otp }, true)).resolves.toBeDefined();
    await expect(svc.verify({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: d.otp }, true)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('sai quá số lần cho phép thì mã bị huỷ, kể cả sau đó nhập đúng', async () => {
    const d: any = await svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP });
    const wrong = d.otp === '000000' ? '111111' : '000000';
    for (let i = 0; i < 3; i++) {
      await expect(svc.verify({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: wrong })).rejects.toBeInstanceOf(BadRequestException);
    }
    await expect(svc.verify({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: d.otp })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('mã hết hạn bị từ chối', async () => {
    const d: any = await svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP });
    d.expiresAt = new Date(Date.now() - 1000);
    await expect(svc.verify({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: d.otp })).rejects.toThrow(/hết hạn/);
  });

  it('mã loại FORGOT không dùng được cho SIGNUP', async () => {
    const d: any = await svc.issue({ email: 'a@gmail.com', type: OTP.FORGOT, userId: 'u1' });
    await expect(svc.verify({ email: 'a@gmail.com', type: OTP.SIGNUP, otp: d.otp })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('invalidate cho phép xin lại ngay khi gửi email thất bại', async () => {
    const d: any = await svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP });
    await svc.invalidate(d._id);
    await expect(svc.issue({ email: 'a@gmail.com', type: OTP.SIGNUP })).resolves.toBeDefined();
  });
});
