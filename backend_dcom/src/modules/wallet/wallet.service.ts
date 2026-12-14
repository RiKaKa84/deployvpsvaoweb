import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomBytes } from 'crypto';
import * as mongoose from 'mongoose';
import { Model } from 'mongoose';
import { CommonReturn } from 'src/common/helpers';
import { EReturnStatus } from 'src/common/common.constant';
import { EmitCommand } from 'src/common/common.emit.command';
import { AppLogger } from 'src/common/logger/app-logger.service';
import { TOKEN_MODEL } from '../token/schemas/token.schema';
import { TOKEN_TRANSACTION_MODEL } from '../token/schemas/token-transaction.schema';
import { TOKEN_TRANSACTION_TYPE } from '../token/token.constant';
import { POST_MODEL } from '../post/schemas/post.schema';
import { USER_MODEL } from '../users/schemas/user.schema';
import { NotificationService } from '../notification/notification.service';
import { NOTIFICATION_TYPE } from '../notification/notification.constant';
import { RoleService } from '../role/role.service';
import { TOPUP_ORDER_MODEL } from './schemas/topup-order.schema';
import {
  AdminTopupQueryDto,
  CreateTopupDto,
  DonateDto,
  WalletHistoryQueryDto,
} from './dtos/wallet.dto';
import {
  DONATE_MAX,
  TOKEN_PRICE_VND,
  TOPUP_EXPIRE_MINUTES,
  TOPUP_MAX,
  TOPUP_MAX_PENDING,
  TOPUP_METHOD,
  TOPUP_MIN,
  TOPUP_PACKAGES,
  TOPUP_POPULAR,
  TOPUP_STATUS,
  bankInfo,
  paymentMode,
  vietQrUrl,
} from './wallet.constants';

const oid = (id: any) => new mongoose.Types.ObjectId(String(id));
const ok = (data: any, message?: string) =>
  CommonReturn({ status: EReturnStatus.SUCCESS, statusCode: HttpStatus.OK, data, message });

/** Bộ ký tự dễ đọc (bỏ 0/O, 1/I) cho mã đơn */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class WalletService {
  constructor(
    @InjectModel(TOKEN_MODEL) private readonly TokenModel: Model<any>,
    @InjectModel(TOKEN_TRANSACTION_MODEL) private readonly TxModel: Model<any>,
    @InjectModel(TOPUP_ORDER_MODEL) private readonly OrderModel: Model<any>,
    @InjectModel(POST_MODEL) private readonly PostModel: Model<any>,
    private readonly notificationService: NotificationService,
    private readonly roleService: RoleService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ------------------------------------------------------------------ Ví
  /** Lấy (hoặc tạo) ví của người dùng — mỗi người một bản ghi trong `tokens` */
  private async ensureWallet(userId: string) {
    return this.TokenModel.findOneAndUpdate(
      { ownerId: oid(userId), isDeleted: false },
      { $setOnInsert: { currentTotal: 0, total: 0 } },
      { upsert: true, new: true },
    ).lean();
  }

  /** Cộng token (nguyên tử) */
  private async credit(userId: string, amount: number) {
    await this.TokenModel.updateOne(
      { ownerId: oid(userId), isDeleted: false },
      { $inc: { currentTotal: amount, total: amount }, $setOnInsert: { ownerId: oid(userId), isDeleted: false } },
      { upsert: true },
    );
  }

  /** Trừ token (nguyên tử) — chỉ thành công khi số dư đủ, không bao giờ âm */
  private async debit(userId: string, amount: number): Promise<boolean> {
    const r = await this.TokenModel.updateOne(
      { ownerId: oid(userId), isDeleted: false, currentTotal: { $gte: amount } },
      { $inc: { currentTotal: -amount } },
    );
    return r.modifiedCount === 1;
  }

  private config() {
    const b = bankInfo();
    return {
      rate: TOKEN_PRICE_VND,
      packages: TOPUP_PACKAGES.map((tokens) => ({
        tokens,
        amountVnd: tokens * TOKEN_PRICE_VND,
        popular: tokens === TOPUP_POPULAR,
      })),
      min: TOPUP_MIN,
      max: TOPUP_MAX,
      donateMax: DONATE_MAX,
      expireMinutes: TOPUP_EXPIRE_MINUTES,
      paymentMode: paymentMode(),
      bank: b.configured
        ? { bankName: b.bankName, accountNo: b.accountNo, accountName: b.accountName }
        : null,
    };
  }

  async summary(userId: string) {
    const wallet: any = await this.ensureWallet(userId);
    const me = oid(userId);
    const [agg] = await this.TxModel.aggregate([
      { $match: { isDeleted: false, $or: [{ senderId: me }, { receiverId: me }] } },
      {
        $group: {
          _id: null,
          topup: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$type', TOKEN_TRANSACTION_TYPE.DEPOSIT] }, { $eq: ['$receiverId', me] }] }, '$quantityToken', 0],
            },
          },
          donated: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$type', TOKEN_TRANSACTION_TYPE.DONATE] }, { $eq: ['$senderId', me] }] }, '$quantityToken', 0],
            },
          },
          received: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$type', TOKEN_TRANSACTION_TYPE.DONATE] }, { $eq: ['$receiverId', me] }] }, '$quantityToken', 0],
            },
          },
        },
      },
    ]);
    const balance = Math.floor(wallet?.currentTotal || 0);
    return ok({
      balance,
      balanceVnd: balance * TOKEN_PRICE_VND,
      stats: {
        topup: agg?.topup || 0,
        donated: agg?.donated || 0,
        received: agg?.received || 0,
      },
      config: this.config(),
    });
  }

  /** Lịch sử: giao dịch token + đơn nạp chưa thành công (đang chờ / hết hạn / bị từ chối) */
  async history(userId: string, q: WalletHistoryQueryDto) {
    const me = oid(userId);
    const type = q.type || 'ALL';
    const page = q.page || 1;
    const limit = q.limit || 10;

    const txMatch: any = { isDeleted: false };
    if (type === 'TOPUP') Object.assign(txMatch, { type: TOKEN_TRANSACTION_TYPE.DEPOSIT, receiverId: me });
    else if (type === 'DONATE') Object.assign(txMatch, { type: TOKEN_TRANSACTION_TYPE.DONATE, senderId: me });
    else if (type === 'RECEIVE') Object.assign(txMatch, { type: TOKEN_TRANSACTION_TYPE.DONATE, receiverId: me });
    else txMatch.$or = [{ senderId: me }, { receiverId: me }];

    const pipeline: any[] = [
      { $match: txMatch },
      {
        $project: {
          createdAt: 1,
          postId: 1,
          message: 1,
          orderCode: 1,
          status: { $ifNull: ['$status', 'success'] },
          kind: {
            $switch: {
              branches: [
                { case: { $eq: ['$type', TOKEN_TRANSACTION_TYPE.DEPOSIT] }, then: 'TOPUP' },
                { case: { $and: [{ $eq: ['$type', TOKEN_TRANSACTION_TYPE.DONATE] }, { $eq: ['$senderId', me] }] }, then: 'DONATE' },
                { case: { $eq: ['$type', TOKEN_TRANSACTION_TYPE.DONATE] }, then: 'RECEIVE' },
                { case: { $eq: ['$type', TOKEN_TRANSACTION_TYPE.STAKE] }, then: 'STAKE' },
                { case: { $eq: ['$type', TOKEN_TRANSACTION_TYPE.TASK] }, then: 'TASK' },
                { case: { $eq: ['$type', TOKEN_TRANSACTION_TYPE.WITHDRAW] }, then: 'WITHDRAW' },
              ],
              default: 'OTHER',
            },
          },
          amount: {
            $cond: [
              { $and: [{ $eq: ['$senderId', me] }, { $ne: ['$type', TOKEN_TRANSACTION_TYPE.DEPOSIT] }] },
              { $multiply: ['$quantityToken', -1] },
              { $cond: [{ $eq: ['$type', TOKEN_TRANSACTION_TYPE.WITHDRAW] }, { $multiply: ['$quantityToken', -1] }, '$quantityToken'] },
            ],
          },
          counterpartId: { $cond: [{ $eq: ['$senderId', me] }, '$receiverId', '$senderId'] },
        },
      },
    ];
    // Đơn nạp chưa thành công cũng hiện trong lịch sử (kèm trạng thái)
    if (type === 'ALL' || type === 'TOPUP') {
      pipeline.push({
        $unionWith: {
          coll: TOPUP_ORDER_MODEL,
          pipeline: [
            { $match: { userId: me, status: { $ne: TOPUP_STATUS.SUCCESS } } },
            {
              $project: {
                createdAt: 1,
                postId: { $literal: null },
                message: { $literal: null },
                orderCode: '$code',
                status: 1,
                kind: { $literal: 'TOPUP' },
                amount: '$tokens',
                counterpartId: { $literal: null },
                expiresAt: 1,
              },
            },
          ],
        },
      });
    }
    pipeline.push(
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          items: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'counterpartId',
                foreignField: '_id',
                as: 'counterpart',
                pipeline: [{ $project: { fullname: 1, avatar: 1 } }],
              },
            },
            { $unwind: { path: '$counterpart', preserveNullAndEmptyArrays: true } },
          ],
          total: [{ $count: 'n' }],
        },
      },
    );
    const [res] = await this.TxModel.aggregate(pipeline);
    const total = res?.total?.[0]?.n || 0;
    return ok({
      items: res?.items || [],
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  }

  /** Bảng xếp hạng người được tặng nhiều nhất (mặc định 7 ngày) */
  async topReceivers(days = 7, limit = 10) {
    const since = new Date(Date.now() - Math.min(Math.max(days, 1), 90) * 86400000);
    const items = await this.TxModel.aggregate([
      { $match: { isDeleted: false, type: TOKEN_TRANSACTION_TYPE.DONATE, createdAt: { $gte: since } } },
      { $group: { _id: '$receiverId', tokens: { $sum: '$quantityToken' }, times: { $sum: 1 } } },
      { $sort: { tokens: -1 } },
      { $limit: Math.min(limit, 20) },
      {
        $lookup: {
          from: USER_MODEL,
          localField: '_id',
          foreignField: '_id',
          as: 'user',
          pipeline: [{ $match: { isDeleted: { $ne: true } } }, { $project: { fullname: 1, avatar: 1 } }],
        },
      },
      { $unwind: '$user' },
    ]);
    return ok({ items, days });
  }

  /** Danh sách người đã tặng token cho một bài viết (xếp theo tổng token) */
  async postDonors(postId: string) {
    if (!mongoose.Types.ObjectId.isValid(postId)) throw new BadRequestException('Bài viết không hợp lệ.');
    const items = await this.TxModel.aggregate([
      { $match: { isDeleted: false, type: TOKEN_TRANSACTION_TYPE.DONATE, postId: oid(postId) } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$senderId',
          tokens: { $sum: '$quantityToken' },
          times: { $sum: 1 },
          lastMessage: { $first: '$message' },
          lastAt: { $first: '$createdAt' },
        },
      },
      { $sort: { tokens: -1, lastAt: -1 } },
      { $limit: 100 },
      {
        $lookup: {
          from: USER_MODEL,
          localField: '_id',
          foreignField: '_id',
          as: 'user',
          pipeline: [{ $project: { fullname: 1, avatar: 1 } }],
        },
      },
      { $unwind: '$user' },
    ]);
    const total = items.reduce((s, x) => s + (x.tokens || 0), 0);
    return ok({ items, total });
  }

  // ------------------------------------------------------------------ Nạp token
  private async newCode(): Promise<string> {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    for (let i = 0; i < 6; i++) {
      const bytes = randomBytes(4);
      let tail = '';
      for (const b of bytes) tail += CODE_CHARS[b % CODE_CHARS.length];
      const code = `DC${ymd}${tail}`;
      if (!(await this.OrderModel.exists({ code }))) return code;
    }
    throw new ConflictException('Không tạo được mã đơn, vui lòng thử lại.');
  }

  /** Đơn quá hạn → chuyển "expired" (nguyên tử, chỉ đơn đang chờ) */
  private async expireStale(filter: any = {}) {
    await this.OrderModel.updateMany(
      { ...filter, status: TOPUP_STATUS.PENDING, expiresAt: { $lt: new Date() } },
      { $set: { status: TOPUP_STATUS.EXPIRED } },
    );
  }

  private orderView(o: any) {
    return {
      code: o.code,
      tokens: o.tokens,
      amountVnd: o.amountVnd,
      method: o.method,
      status: o.status,
      createdAt: o.createdAt,
      expiresAt: o.expiresAt,
      paidAt: o.paidAt,
      qrUrl: o.status === TOPUP_STATUS.PENDING ? vietQrUrl(o.amountVnd, o.code) : null,
      transferContent: o.code,
      paymentMode: paymentMode(),
      bank: this.config().bank,
    };
  }

  async createTopup(userId: string, dto: CreateTopupDto, meta: Record<string, any> = {}) {
    await this.expireStale({ userId: oid(userId) });
    const pending = await this.OrderModel.countDocuments({ userId: oid(userId), status: TOPUP_STATUS.PENDING });
    if (pending >= TOPUP_MAX_PENDING) {
      throw new BadRequestException(
        `Bạn đang có ${pending} đơn nạp chưa thanh toán. Hãy hoàn tất hoặc chờ đơn cũ hết hạn (${TOPUP_EXPIRE_MINUTES} phút).`,
      );
    }
    // Giá luôn tính ở server từ số token — không tin số tiền từ client
    const tokens = Math.floor(dto.tokens);
    const amountVnd = tokens * TOKEN_PRICE_VND;
    const order = await this.OrderModel.create({
      userId: oid(userId),
      code: await this.newCode(),
      tokens,
      amountVnd,
      method: dto.method || TOPUP_METHOD.VIETQR,
      status: TOPUP_STATUS.PENDING,
      expiresAt: new Date(Date.now() + TOPUP_EXPIRE_MINUTES * 60000),
    });
    AppLogger.audit('TOPUP_CREATED', { ...meta, userId, code: order.code, tokens, amountVnd });
    return ok({ order: this.orderView(order.toObject()) }, 'Đã tạo đơn nạp.');
  }

  async getTopup(userId: string, code: string) {
    await this.expireStale({ code });
    const order: any = await this.OrderModel.findOne({ code, userId: oid(userId) }).lean();
    if (!order) throw new NotFoundException('Không tìm thấy đơn nạp.');
    const wallet: any = order.status === TOPUP_STATUS.SUCCESS ? await this.ensureWallet(userId) : null;
    return ok({ order: this.orderView(order), balance: wallet ? Math.floor(wallet.currentTotal || 0) : undefined });
  }

  async cancelTopup(userId: string, code: string, meta: Record<string, any> = {}) {
    const order = await this.OrderModel.findOneAndUpdate(
      { code, userId: oid(userId), status: TOPUP_STATUS.PENDING },
      { $set: { status: TOPUP_STATUS.FAILED, note: 'Người dùng hủy' } },
      { new: true },
    ).lean();
    if (!order) throw new BadRequestException('Đơn không còn ở trạng thái chờ thanh toán.');
    AppLogger.audit('TOPUP_CANCELLED', { ...meta, userId, code });
    return ok({ order: this.orderView(order) }, 'Đã hủy đơn nạp.');
  }

  /**
   * Hoàn tất đơn: chỉ một lần duy nhất (đổi pending → success có điều kiện),
   * sau đó cộng token và ghi giao dịch DEPOSIT.
   */
  private async completeOrder(code: string, by: 'SANDBOX' | 'ADMIN', adminId?: string, note?: string) {
    const order: any = await this.OrderModel.findOneAndUpdate(
      { code, status: TOPUP_STATUS.PENDING, ...(by === 'SANDBOX' ? { expiresAt: { $gte: new Date() } } : {}) },
      {
        $set: {
          status: TOPUP_STATUS.SUCCESS,
          paidAt: new Date(),
          confirmedBy: by,
          ...(adminId ? { adminId: oid(adminId) } : {}),
          ...(note ? { note } : {}),
        },
      },
      { new: true },
    ).lean();
    if (!order) return null;
    await this.credit(String(order.userId), order.tokens);
    await this.TxModel.create({
      type: TOKEN_TRANSACTION_TYPE.DEPOSIT,
      receiverId: order.userId,
      quantityToken: order.tokens,
      orderCode: order.code,
      status: 'success',
    });
    return order;
  }

  async simulateTopup(userId: string, code: string, meta: Record<string, any> = {}) {
    if (paymentMode() !== 'sandbox') {
      throw new ForbiddenException('Chỉ dùng được ở chế độ thử nghiệm (PAYMENT_MODE=sandbox).');
    }
    const own = await this.OrderModel.exists({ code, userId: oid(userId) });
    if (!own) throw new NotFoundException('Không tìm thấy đơn nạp.');
    const order = await this.completeOrder(code, 'SANDBOX');
    if (!order) throw new BadRequestException('Đơn đã được xử lý hoặc đã hết hạn.');
    AppLogger.audit('TOPUP_SIMULATED', { ...meta, userId, code, tokens: order.tokens });
    return this.getTopup(userId, code);
  }

  // ------------------------------------------------------------------ Tặng token
  async donate(userId: string, dto: DonateDto, meta: Record<string, any> = {}) {
    const amount = Math.floor(dto.amount);
    const message = (dto.message || '').replace(/\s+/g, ' ').trim().slice(0, 100) || null;
    const post: any = await this.PostModel.findOne({ _id: oid(dto.postId), isDeleted: false }).lean();
    if (!post) throw new NotFoundException('Bài viết không tồn tại hoặc đã bị xóa.');
    const receiverId = String(post.ownerId);
    if (receiverId === String(userId)) {
      throw new BadRequestException('Bạn không thể tự tặng token cho bài viết của mình.');
    }
    if (await this.roleService.isBanned(receiverId)) {
      throw new BadRequestException('Tài khoản nhận đã bị khóa, không thể tặng token.');
    }

    const idempotencyKey = `donate:${userId}:${dto.idempotencyKey}`;
    // 1) Giữ chỗ giao dịch bằng khóa duy nhất → 2 request trùng khóa không thể cùng chạy
    let tx: any;
    try {
      tx = await this.TxModel.create({
        type: TOKEN_TRANSACTION_TYPE.DONATE,
        senderId: oid(userId),
        receiverId: post.ownerId,
        postId: post._id,
        quantityToken: amount,
        message,
        idempotencyKey,
        status: 'pending',
        isDeleted: true, // chưa tính vào thống kê cho tới khi thành công
      });
    } catch (err: any) {
      if (err?.code === 11000) {
        const prev: any = await this.TxModel.findOne({ idempotencyKey }).lean();
        if (prev?.status === 'success') {
          const w: any = await this.ensureWallet(userId);
          return ok({ replay: true, balance: Math.floor(w.currentTotal || 0), amount: prev.quantityToken }, 'Giao dịch đã được xử lý trước đó.');
        }
        throw new ConflictException('Giao dịch đang được xử lý, vui lòng đợi.');
      }
      throw err;
    }

    // 2) Trừ ví người tặng (chỉ khi đủ số dư)
    const debited = await this.debit(userId, amount);
    if (!debited) {
      await this.TxModel.deleteOne({ _id: tx._id });
      AppLogger.audit('TOKEN_DONATE_FAILED', { ...meta, userId, postId: dto.postId, amount, reason: 'INSUFFICIENT' });
      throw new BadRequestException('Số dư token không đủ. Hãy nạp thêm để tặng.');
    }

    // 3) Cộng ví tác giả, xác nhận giao dịch (tổng token của bài tính từ các giao dịch này)
    try {
      await this.credit(receiverId, amount);
      await this.TxModel.updateOne({ _id: tx._id }, { $set: { status: 'success', isDeleted: false } });
    } catch (err) {
      // Hoàn tiền nếu bước cộng lỗi
      await this.credit(userId, amount).catch(() => undefined);
      await this.TxModel.deleteOne({ _id: tx._id }).catch(() => undefined);
      AppLogger.audit('TOKEN_DONATE_FAILED', { ...meta, userId, postId: dto.postId, amount, reason: 'CREDIT_ERROR' });
      throw err;
    }
    AppLogger.audit('TOKEN_DONATED', { ...meta, userId, receiverId, postId: dto.postId, amount });

    // 4) Thông báo cho tác giả: "X đã tặng bạn N token cho bài viết của bạn"
    try {
      await this.notificationService.createNotification({
        senderId: String(userId),
        receiverId,
        postId: String(post._id),
        type: NOTIFICATION_TYPE.DONATE_TOKEN,
        quantity: amount,
      } as any);
      this.eventEmitter.emit(EmitCommand.NOTIFICATION_GET_NEW_COUNT, { receiverId });
    } catch {
      /* lỗi gửi thông báo không làm hỏng giao dịch */
    }

    const [wallet, totalAgg]: any = await Promise.all([
      this.ensureWallet(userId),
      this.TxModel.aggregate([
        { $match: { isDeleted: false, postId: post._id } },
        { $group: { _id: null, total: { $sum: '$quantityToken' } } },
      ]),
    ]);
    return ok(
      { amount, balance: Math.floor(wallet.currentTotal || 0), postTotalToken: totalAgg?.[0]?.total || amount },
      'Tặng token thành công.',
    );
  }

  // ------------------------------------------------------------------ Quản trị
  async adminListTopups(q: AdminTopupQueryDto) {
    await this.expireStale();
    const page = q.page || 1;
    const limit = q.limit || 20;
    const match: any = {};
    if (q.status && q.status !== 'ALL') match.status = q.status;
    if (q.keyword) {
      const k = q.keyword.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (k) match.code = { $regex: `^${k}` };
    }
    const [res] = await this.OrderModel.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          items: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $lookup: {
                from: USER_MODEL,
                localField: 'userId',
                foreignField: '_id',
                as: 'user',
                pipeline: [{ $project: { fullname: 1, avatar: 1, email: 1 } }],
              },
            },
            { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
          ],
          total: [{ $count: 'n' }],
        },
      },
    ]);
    const [sum] = await this.OrderModel.aggregate([
      {
        $group: {
          _id: null,
          pending: { $sum: { $cond: [{ $eq: ['$status', TOPUP_STATUS.PENDING] }, 1, 0] } },
          successCount: { $sum: { $cond: [{ $eq: ['$status', TOPUP_STATUS.SUCCESS] }, 1, 0] } },
          revenueVnd: { $sum: { $cond: [{ $eq: ['$status', TOPUP_STATUS.SUCCESS] }, '$amountVnd', 0] } },
          tokens: { $sum: { $cond: [{ $eq: ['$status', TOPUP_STATUS.SUCCESS] }, '$tokens', 0] } },
        },
      },
    ]);
    const total = res?.total?.[0]?.n || 0;
    return ok({
      items: res?.items || [],
      total,
      page,
      limit,
      summary: {
        pending: sum?.pending || 0,
        success: sum?.successCount || 0,
        revenueVnd: sum?.revenueVnd || 0,
        tokens: sum?.tokens || 0,
      },
      paymentMode: paymentMode(),
    });
  }

  async adminApprove(adminId: string, code: string, note?: string, meta: Record<string, any> = {}) {
    // Admin được duyệt cả đơn vừa hết hạn (khách chuyển khoản trễ) sau khi đối soát sao kê
    await this.OrderModel.updateOne(
      { code, status: TOPUP_STATUS.EXPIRED },
      { $set: { status: TOPUP_STATUS.PENDING } },
    );
    const order = await this.completeOrder(code, 'ADMIN', adminId, note);
    if (!order) throw new BadRequestException('Đơn không ở trạng thái chờ duyệt.');
    AppLogger.audit('TOPUP_APPROVED', { ...meta, userId: adminId, code, tokens: order.tokens, owner: String(order.userId) });
    return ok({ code }, 'Đã duyệt đơn và cộng token.');
  }

  async adminReject(adminId: string, code: string, note?: string, meta: Record<string, any> = {}) {
    const order = await this.OrderModel.findOneAndUpdate(
      { code, status: { $in: [TOPUP_STATUS.PENDING, TOPUP_STATUS.EXPIRED] } },
      { $set: { status: TOPUP_STATUS.FAILED, adminId: oid(adminId), note: note || 'Admin từ chối' } },
      { new: true },
    ).lean();
    if (!order) throw new BadRequestException('Đơn không ở trạng thái có thể từ chối.');
    AppLogger.audit('TOPUP_REJECTED', { ...meta, userId: adminId, code });
    return ok({ code }, 'Đã từ chối đơn nạp.');
  }
}
