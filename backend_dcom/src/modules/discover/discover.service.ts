import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';

const TZ = 'Asia/Ho_Chi_Minh';

/** Bỏ thẻ HTML và HTML entity trước khi tìm hashtag */
function plainText(html: string): string {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[#\w]+;/g, ' ');
}

@Injectable()
export class DiscoverService {
  private cache = new Map<string, { at: number; data: any }>();

  constructor(@InjectConnection() private readonly connection: Connection) {}

  private async cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < ttlMs) return hit.data;
    const data = await fn();
    this.cache.set(key, { at: Date.now(), data });
    return data;
  }

  /** Hashtag xuất hiện nhiều nhất trong bài viết N ngày gần đây (cache 5 phút) */
  async trendingTags(days = 7, limit = 8) {
    return this.cached(`tags:${days}:${limit}`, 5 * 60e3, async () => {
      const since = new Date(Date.now() - days * 864e5);
      const db = this.connection.db;
      const docs = await db
        .collection('post-normals')
        .find(
          { createdAt: { $gte: since }, isDeleted: { $ne: true }, content: { $regex: '#' } },
          { projection: { content: 1 } },
        )
        .sort({ createdAt: -1 })
        .limit(2000)
        .toArray();
      const count = new Map<string, number>();
      const re = /(^|[^\p{L}\d_&])#([\p{L}\d_]{2,30})/gu;
      for (const d of docs) {
        const seen = new Set<string>();
        const text = plainText(d.content);
        re.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = re.exec(text)) !== null) {
          const tag = m[2].toLowerCase();
          if (/^\d+$/.test(tag) || seen.has(tag)) continue;
          seen.add(tag);
          count.set(tag, (count.get(tag) || 0) + 1);
        }
      }
      return [...count.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([tag, posts]) => ({ tag, posts }));
    });
  }

  private async friendIds(userId: string): Promise<Types.ObjectId[]> {
    const uid = new Types.ObjectId(userId);
    const rels = await this.connection.db
      .collection('user-relationships')
      .find(
        { users: uid, relationship: 'friend', isDeleted: { $ne: true }, isBlocked: { $ne: true } },
        { projection: { users: 1 } },
      )
      .limit(5000)
      .toArray();
    const ids: Types.ObjectId[] = [];
    for (const r of rels) {
      for (const u of r.users || []) if (String(u) !== String(uid)) ids.push(u);
    }
    return ids;
  }

  /** Bạn bè có sinh nhật hôm nay (giờ Việt Nam) */
  async birthdays(userId: string) {
    const ids = await this.friendIds(userId);
    if (!ids.length) return [];
    const now = new Date();
    const vn = new Date(now.toLocaleString('en-US', { timeZone: TZ }));
    return this.connection.db
      .collection('users')
      .find(
        {
          _id: { $in: ids },
          isDeleted: { $ne: true },
          dateOfBirth: { $ne: null },
          $expr: {
            $and: [
              { $eq: [{ $dayOfMonth: { date: '$dateOfBirth', timezone: TZ } }, vn.getDate()] },
              { $eq: [{ $month: { date: '$dateOfBirth', timezone: TZ } }, vn.getMonth() + 1] },
            ],
          },
        },
        { projection: { fullname: 1, avatar: 1, dateOfBirth: 1 } },
      )
      .limit(10)
      .toArray();
  }

  /** Số liệu cho thẻ "Hoàn thiện tài khoản" và hồ sơ */
  async overview(userId: string) {
    const uid = new Types.ObjectId(userId);
    const db = this.connection.db;
    const [posts, friends] = await Promise.all([
      db.collection('posts').countDocuments({ ownerId: uid, isDeleted: { $ne: true } }),
      this.friendIds(userId).then((x) => x.length),
    ]);
    const securityVisited = await db
      .collection('security_events')
      .countDocuments({ userId: uid, event: { $in: ['PASSWORD_CHANGED', 'SESSIONS_REVOKED'] } })
      .catch(() => 0);
    return { posts, friends, securityReviewed: securityVisited > 0 };
  }
}
