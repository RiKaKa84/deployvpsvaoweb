# -*- coding: utf-8 -*-
"""
Thuật toán LIÊN KẾT (join) bảng thuộc tính với lớp dữ liệu không gian.

Mô-đun viết bằng Python thuần, KHÔNG phụ thuộc QGIS, để có thể kiểm thử
độc lập (xem tests/test_core.py). Phần giao tiếp với QGIS nằm ở qgis_utils.py.

Ý tưởng giải thuật (hash join):
    1. Chuẩn hóa giá trị khóa của cả hai phía (bỏ khoảng trắng, không phân biệt
       hoa/thường, chuẩn hóa Unicode NFC, chuẩn hóa mã số 001 = 1 = 1.0,
       tùy chọn bỏ dấu tiếng Việt).
    2. Xây dựng bảng băm (dict) từ bảng thuộc tính: khóa -> [chỉ số dòng].
    3. Duyệt từng đối tượng không gian, tra khóa trong bảng băm  -> O(n + m).
    4. Sinh danh sách cặp (chỉ số đối tượng, chỉ số dòng bảng | None) theo
       kiểu liên kết (left / inner) và quan hệ (1-1 / 1-n), đồng thời ghi nhận
       các khóa không khớp, khóa rỗng, khóa trùng để báo cáo kiểm tra.
"""
import math
import re
import unicodedata

_INT_RE = re.compile(r'^[+-]?\d+$')
_FLOAT_RE = re.compile(r'^[+-]?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?$')

HOW_LEFT = 'left'
HOW_INNER = 'inner'
REL_ONE_TO_ONE = 'one_to_one'
REL_ONE_TO_MANY = 'one_to_many'


def remove_accents(text):
    """Bỏ dấu tiếng Việt: 'Đống Đa' -> 'Dong Da'."""
    text = text.replace('đ', 'd').replace('Đ', 'D')
    decomposed = unicodedata.normalize('NFD', text)
    return ''.join(ch for ch in decomposed if unicodedata.category(ch) != 'Mn')


def _canonical_float(x):
    if x.is_integer() and abs(x) < 1e15:
        return str(int(x))
    return repr(x)


def normalize_key(value, case_sensitive=False, trim=True, numeric=True,
                  accent_insensitive=False):
    """Chuẩn hóa một giá trị khóa liên kết. Trả về chuỗi hoặc None (khóa rỗng)."""
    if value is None:
        return None
    if isinstance(value, bool):
        text = str(value)
    elif isinstance(value, int):
        text = str(value)
    elif isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return None
        text = _canonical_float(value) if numeric else str(value)
    else:
        text = unicodedata.normalize('NFC', str(value))
        if trim:
            text = text.strip()
        if numeric:
            if _INT_RE.match(text):
                text = str(int(text))                 # '007' -> '7'
            elif _FLOAT_RE.match(text):
                text = _canonical_float(float(text))  # '7.0' -> '7'
    if text == '':
        return None
    if accent_insensitive:
        text = remove_accents(text)
    if not case_sensitive:
        text = text.casefold()
    return text


class JoinReport(object):
    """Kết quả ghép cặp + các thông tin phục vụ kiểm tra chất lượng liên kết."""

    def __init__(self):
        self.pairs = []             # [(chỉ số đối tượng, chỉ số dòng bảng | None)]
        self.n_target = 0           # số đối tượng không gian
        self.n_table = 0            # số dòng bảng thuộc tính
        self.matched_target = []    # chỉ số đối tượng tìm được dòng khớp
        self.unmatched_target = []  # chỉ số đối tượng không khớp
        self.unmatched_table = []   # chỉ số dòng bảng không khớp đối tượng nào
        self.null_target = []       # đối tượng có khóa rỗng
        self.null_table = []        # dòng bảng có khóa rỗng
        self.duplicate_keys = {}    # khóa -> số dòng bảng có cùng khóa
        self.how = HOW_LEFT
        self.relation = REL_ONE_TO_ONE

    @property
    def n_output(self):
        return len(self.pairs)

    @property
    def match_rate(self):
        if not self.n_target:
            return 0.0
        return 100.0 * len(self.matched_target) / self.n_target

    def matched_flags(self):
        """Danh sách True/False tương ứng từng bản ghi kết quả (đã khớp hay chưa)."""
        return [j is not None for _, j in self.pairs]

    def summary_lines(self, target_keys=None, table_keys=None, max_list=15):
        """Báo cáo dạng văn bản (tiếng Việt)."""
        how = 'Left join (giữ mọi đối tượng)' if self.how == HOW_LEFT \
            else 'Inner join (chỉ đối tượng khớp)'
        rel = 'Quan hệ 1-1 (lấy dòng khớp đầu tiên)' if self.relation == REL_ONE_TO_ONE \
            else 'Quan hệ 1-n (mỗi dòng khớp một bản ghi)'
        lines = [
            'KIỂU LIÊN KẾT: {} – {}'.format(how, rel),
            'Số đối tượng không gian       : {}'.format(self.n_target),
            'Số dòng bảng thuộc tính       : {}'.format(self.n_table),
            'Số đối tượng khớp             : {} ({:.1f}%)'.format(
                len(self.matched_target), self.match_rate),
            'Số đối tượng KHÔNG khớp       : {}'.format(len(self.unmatched_target)),
            'Số dòng bảng KHÔNG khớp       : {}'.format(len(self.unmatched_table)),
            'Số khóa rỗng (lớp / bảng)     : {} / {}'.format(
                len(self.null_target), len(self.null_table)),
            'Số khóa trùng trong bảng      : {}'.format(len(self.duplicate_keys)),
            'Số bản ghi kết quả            : {}'.format(self.n_output),
        ]

        def _fmt(indices, keys):
            items = [repr(keys[i]) if keys is not None else '#{}'.format(i)
                     for i in indices[:max_list]]
            more = ' … (+{})'.format(len(indices) - max_list) if len(indices) > max_list else ''
            return ', '.join(items) + more

        if self.unmatched_target:
            lines.append('  - Khóa đối tượng không khớp: ' + _fmt(self.unmatched_target, target_keys))
        if self.unmatched_table:
            lines.append('  - Khóa dòng bảng không khớp: ' + _fmt(self.unmatched_table, table_keys))
        if self.duplicate_keys:
            dup = list(self.duplicate_keys.items())[:max_list]
            lines.append('  - Khóa trùng (khóa: số dòng): ' +
                         ', '.join('{}: {}'.format(k, n) for k, n in dup))
            if self.relation == REL_ONE_TO_ONE:
                lines.append('    Lưu ý: quan hệ 1-1 chỉ lấy dòng đầu tiên; '
                             'hãy dùng quan hệ 1-n nếu muốn giữ mọi dòng.')
        if not self.unmatched_target and not self.unmatched_table and not self.duplicate_keys:
            lines.append('=> Dữ liệu khớp hoàn toàn, không phát hiện bất thường.')
        return lines


def join_pairs(target_keys, table_keys, how=HOW_LEFT, relation=REL_ONE_TO_ONE,
               case_sensitive=False, trim=True, numeric=True,
               accent_insensitive=False):
    """Ghép cặp đối tượng không gian với dòng bảng thuộc tính theo khóa.

    :param target_keys: danh sách giá trị khóa của lớp không gian (theo thứ tự đối tượng)
    :param table_keys:  danh sách giá trị khóa của bảng thuộc tính
    :return: JoinReport
    """
    if how not in (HOW_LEFT, HOW_INNER):
        raise ValueError('Kiểu liên kết không hợp lệ: {}'.format(how))
    if relation not in (REL_ONE_TO_ONE, REL_ONE_TO_MANY):
        raise ValueError('Quan hệ không hợp lệ: {}'.format(relation))

    def norm(v):
        return normalize_key(v, case_sensitive=case_sensitive, trim=trim,
                             numeric=numeric, accent_insensitive=accent_insensitive)

    rep = JoinReport()
    rep.how, rep.relation = how, relation
    rep.n_target, rep.n_table = len(target_keys), len(table_keys)

    # Bước 2: bảng băm khóa -> danh sách dòng
    table_norm = [norm(k) for k in table_keys]
    index = {}
    for j, nk in enumerate(table_norm):
        if nk is None:
            rep.null_table.append(j)
        else:
            index.setdefault(nk, []).append(j)
    rep.duplicate_keys = {k: len(v) for k, v in index.items() if len(v) > 1}

    # Bước 3-4: duyệt đối tượng không gian
    target_norm_set = set()
    for i, key in enumerate(target_keys):
        nk = norm(key)
        if nk is None:
            rep.null_target.append(i)
        else:
            target_norm_set.add(nk)
        rows = index.get(nk) if nk is not None else None
        if rows:
            rep.matched_target.append(i)
            if relation == REL_ONE_TO_MANY:
                rep.pairs.extend((i, j) for j in rows)
            else:
                rep.pairs.append((i, rows[0]))
        else:
            rep.unmatched_target.append(i)
            if how == HOW_LEFT:
                rep.pairs.append((i, None))

    rep.unmatched_table = [j for j, nk in enumerate(table_norm)
                           if nk is not None and nk not in target_norm_set]
    return rep


def suggest_key_pairs(target_columns, table_columns, top=5, **norm_opts):
    """Gợi ý cặp trường liên kết dựa trên mức độ trùng khớp giá trị.

    :param target_columns: {tên trường: [giá trị]} của lớp không gian
    :param table_columns:  {tên trường: [giá trị]} của bảng thuộc tính
    :return: [(trường lớp, trường bảng, số giá trị khớp, tỷ lệ khớp %)] giảm dần
    """
    def distinct(values):
        out = set()
        for v in values:
            nk = normalize_key(v, **norm_opts)
            if nk is not None:
                out.add(nk)
        return out

    t_sets = {name: distinct(vals) for name, vals in target_columns.items()}
    b_sets = {name: distinct(vals) for name, vals in table_columns.items()}
    result = []
    for tn, ts in t_sets.items():
        if not ts:
            continue
        for bn, bs in b_sets.items():
            if not bs:
                continue
            inter = len(ts & bs)
            if inter == 0:
                continue
            rate = 100.0 * inter / len(ts)
            # Ưu tiên trường có nhiều giá trị phân biệt (giống khóa hơn)
            uniq = min(len(ts), len(bs))
            same_name = 1 if tn.lower() == bn.lower() else 0
            result.append((tn, bn, inter, rate, uniq, same_name))
    result.sort(key=lambda r: (r[2], r[3], r[4], r[5]), reverse=True)
    return [(r[0], r[1], r[2], r[3]) for r in result[:top]]


def output_field_names(existing_names, join_names, prefix=''):
    """Đặt tên trường liên kết, tránh trùng tên (không phân biệt hoa/thường)."""
    used = set(n.lower() for n in existing_names)
    result = []
    for name in join_names:
        base = '{}{}'.format(prefix or '', name)
        cand, k = base, 2
        while cand.lower() in used:
            cand = '{}_{}'.format(base, k)
            k += 1
        used.add(cand.lower())
        result.append(cand)
    return result
