import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { AppLogger } from 'src/common/logger/app-logger.service';
import {
  SECURITY_EVENT_MODEL,
  SecurityEventDocument,
} from './schemas/security-event.schema';
import {
  ACCOUNT_EVENT_TYPES,
  THREAT_EVENT_TYPES,
} from './security.constants';
import { AdminSecurityQueryDto, PageDto } from './dtos/query-security.dto';

const KNOWN_FIELDS = ['userId', 'email', 'ip', 'userAgent', 'country', 'method', 'url'];

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class SecurityService implements OnModuleInit {
  constructor(
    @InjectModel(SECURITY_EVENT_MODEL)
    private readonly EventModel: Model<SecurityEventDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  /** Mọi lời gọi AppLogger.audit() đều được lưu thêm vào MongoDB */
  onModuleInit() {
    AppLogger.setAuditSink((event, data) => this.record(event, data));
  }

  record(event: string, data: Record<string, any> = {}) {
    // 401 do token hết hạn rất nhiều và vô hại → chỉ giữ trong file log
    if (event === 'ACCESS_DENIED' && data.status === 401) return;
    const doc: Record<string, any> = { event, meta: {} };
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined || v === null) continue;
      if (KNOWN_FIELDS.includes(k)) doc[k] = v;
      else doc.meta[k] = v;
    }
    if (doc.userId && !Types.ObjectId.isValid(String(doc.userId))) {
      doc.meta.userId = doc.userId;
      delete doc.userId;
    }
    if (doc.userAgent) doc.userAgent = String(doc.userAgent).slice(0, 300);
    this.EventModel.create(doc).catch(() => undefined);
  }

  // ---------------- Người dùng ----------------

  async myEvents(userId: string, q: PageDto) {
    const page = q.page || 1;
    const limit = q.limit || 20;
    const filter = { userId: new Types.ObjectId(userId), event: { $in: ACCOUNT_EVENT_TYPES } };
    const [items, total] = await Promise.all([
      this.EventModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-meta.trace')
        .lean(),
      this.EventModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async mySummary(userId: string, sessionsRevokedAt?: Date) {
    const uid = new Types.ObjectId(userId);
    const since7d = new Date(Date.now() - 7 * 864e5);
    const [logins, failed7d, lastPwd, devices] = await Promise.all([
      this.EventModel.find({ userId: uid, event: 'LOGIN_SUCCESS' })
        .sort({ createdAt: -1 })
        .limit(2)
        .lean(),
      this.EventModel.countDocuments({
        userId: uid,
        event: { $in: ['LOGIN_FAILED', 'CHANGE_PASSWORD_FAILED', 'OTP_INCORRECT'] },
        createdAt: { $gte: since7d },
      }),
      this.EventModel.findOne({
        userId: uid,
        event: { $in: ['PASSWORD_CHANGED', 'PASSWORD_RESET'] },
      })
        .sort({ createdAt: -1 })
        .lean(),
      // Thiết bị = tổ hợp trình duyệt + IP đã đăng nhập thành công trong 30 ngày
      this.EventModel.aggregate([
        {
          $match: {
            userId: uid,
            event: 'LOGIN_SUCCESS',
            createdAt: { $gte: new Date(Date.now() - 30 * 864e5) },
          },
        },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: { ua: '$userAgent', ip: '$ip' },
            lastSeen: { $first: '$createdAt' },
            country: { $first: '$country' },
            count: { $sum: 1 },
          },
        },
        { $sort: { lastSeen: -1 } },
        { $limit: 10 },
      ]),
    ]);
    return {
      currentLogin: logins[0] || null,
      previousLogin: logins[1] || null,
      failedAttempts7d: failed7d,
      passwordChangedAt: lastPwd?.createdAt || null,
      sessionsRevokedAt: sessionsRevokedAt || null,
      devices: devices.map((d) => ({
        userAgent: d._id.ua,
        ip: d._id.ip,
        country: d.country,
        lastSeen: d.lastSeen,
        count: d.count,
        revoked: sessionsRevokedAt ? d.lastSeen < sessionsRevokedAt : false,
      })),
    };
  }

  // ---------------- Admin ----------------

  async adminEvents(q: AdminSecurityQueryDto) {
    const page = q.page || 1;
    const limit = q.limit || 20;
    const filter: Record<string, any> = {};
    if (q.event) filter.event = q.event;
    if (q.ip) filter.ip = q.ip;
    if (q.email) filter.email = { $regex: escapeRegex(q.email.trim()), $options: 'i' };
    if (q.from || q.to) {
      filter.createdAt = {};
      if (q.from) filter.createdAt.$gte = new Date(q.from);
      if (q.to) filter.createdAt.$lte = new Date(new Date(q.to).getTime() + 864e5 - 1);
    }
    const [items, total] = await Promise.all([
      this.EventModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate({ path: 'userId', select: 'email fullname avatar' })
        .lean(),
      this.EventModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async adminStats(hours = 24) {
    const since = new Date(Date.now() - hours * 3600e3);
    const unit = hours > 72 ? 'day' : 'hour';
    const [byEvent, timeline, topIps, topEmails] = await Promise.all([
      this.EventModel.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: '$event', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      this.EventModel.aggregate([
        {
          $match: {
            createdAt: { $gte: since },
            event: { $in: [...THREAT_EVENT_TYPES, 'LOGIN_SUCCESS'] },
          },
        },
        {
          $group: {
            _id: {
              t: { $dateTrunc: { date: '$createdAt', unit, timezone: 'Asia/Ho_Chi_Minh' } },
              threat: { $cond: [{ $eq: ['$event', 'LOGIN_SUCCESS'] }, 'ok', 'threat'] },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.t': 1 } },
      ]),
      this.EventModel.aggregate([
        { $match: { createdAt: { $gte: since }, event: { $in: THREAT_EVENT_TYPES }, ip: { $exists: true } } },
        { $group: { _id: '$ip', count: { $sum: 1 }, country: { $first: '$country' }, events: { $addToSet: '$event' } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      this.EventModel.aggregate([
        { $match: { createdAt: { $gte: since }, event: 'LOGIN_FAILED', email: { $exists: true } } },
        { $group: { _id: '$email', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
    ]);
    const counts: Record<string, number> = {};
    for (const e of byEvent) counts[e._id] = e.count;
    const threats = THREAT_EVENT_TYPES.reduce((s, k) => s + (counts[k] || 0), 0);
    return {
      hours,
      unit,
      counts,
      threats,
      timeline: timeline.map((t) => ({ time: t._id.t, kind: t._id.threat, count: t.count })),
      topIps: topIps.map((t) => ({ ip: t._id, count: t.count, country: t.country, events: t.events })),
      topEmails: topEmails.map((t) => ({ email: t._id, count: t.count })),
    };
  }

  async systemStatus() {
    const db = this.connection.db;
    const [users, posts, events] = await Promise.all([
      db.collection('users').countDocuments({ isDeleted: { $ne: true } }),
      db.collection('posts').estimatedDocumentCount().catch(() => 0),
      this.EventModel.estimatedDocumentCount(),
    ]);
    return {
      api: 'ok',
      db: this.connection.readyState === 1 ? 'up' : 'down',
      uptimeSec: Math.round(process.uptime()),
      node: process.version,
      memoryMB: Math.round(process.memoryUsage().rss / 1048576),
      load: os.loadavg().map((n) => Math.round(n * 100) / 100),
      counts: { users, posts, securityEvents: events },
      backups: this.listBackups(),
      time: new Date().toISOString(),
    };
  }

  /**
   * Trạng thái backup: deploy/backup.sh ghi file backup-status.json vào thư mục log
   * (container chỉ đọc file này, không cần quyền vào /var/backups của root).
   */
  private listBackups() {
    const file = path.join(process.env.LOG_DIR || path.join(process.cwd(), 'logs'), 'backup-status.json');
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      const items = Array.isArray(data.items) ? data.items : [];
      return { latest: items[0] || null, total: items.length, items: items.slice(0, 10), updatedAt: data.updatedAt };
    } catch {
      return { latest: null, total: 0, items: [] };
    }
  }
}
