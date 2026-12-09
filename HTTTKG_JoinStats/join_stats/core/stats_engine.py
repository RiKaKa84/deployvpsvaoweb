# -*- coding: utf-8 -*-
"""
Thuật toán THỐNG KÊ theo danh mục (group-by + aggregate) và KIỂM TRA kết quả.

Python thuần, không phụ thuộc QGIS.

Giải thuật:
    1. Duyệt các bản ghi (category, value) một lần, gom giá trị số vào từng
       nhóm danh mục bằng dict  -> O(n).
    2. Với mỗi nhóm, áp dụng các hàm thống kê đã chọn (count, sum, mean ...).
    3. Tính dòng TỔNG CỘNG trên toàn bộ dữ liệu (không qua nhóm).
    4. Kiểm tra chéo: tổng các nhóm phải bằng giá trị tính trực tiếp trên toàn
       bộ dữ liệu (count, sum, min, max, mean có trọng số ...).
"""
import math
from collections import OrderedDict

NULL_CATEGORY = '(Không xác định)'

# mã hàm -> nhãn hiển thị tiếng Việt
FUNCTIONS = OrderedDict([
    ('count', 'Đếm số bản ghi (count)'),
    ('count_values', 'Đếm số giá trị có dữ liệu'),
    ('count_distinct', 'Đếm giá trị phân biệt'),
    ('sum', 'Tổng (sum)'),
    ('mean', 'Trung bình (mean)'),
    ('median', 'Trung vị (median)'),
    ('min', 'Nhỏ nhất (min)'),
    ('max', 'Lớn nhất (max)'),
    ('range', 'Khoảng biến thiên (max - min)'),
    ('stdev', 'Độ lệch chuẩn mẫu (stdev)'),
    ('variance', 'Phương sai mẫu (variance)'),
    ('percent', 'Tỷ lệ % so với tổng (sum)'),
])

# Các hàm không cần trường số liệu (chỉ đếm bản ghi)
FUNCTIONS_WITHOUT_VALUE = ('count',)

SHORT_NAMES = {
    'count': 'so_ban_ghi', 'count_values': 'so_gia_tri', 'count_distinct': 'so_phan_biet',
    'sum': 'tong', 'mean': 'trung_binh', 'median': 'trung_vi', 'min': 'nho_nhat',
    'max': 'lon_nhat', 'range': 'khoang_bt', 'stdev': 'do_lech_chuan',
    'variance': 'phuong_sai', 'percent': 'ty_le_pt',
}


def to_number(value):
    """Chuyển giá trị sang float; trả về None nếu không phải số.

    Hỗ trợ chuỗi '1 234,5' / '1,234.5' / '1.234.567' thường gặp trong bảng Excel.
    """
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        x = float(value)
        return None if math.isnan(x) or math.isinf(x) else x
    text = str(value).strip().replace('\u00a0', '').replace(' ', '')
    if not text:
        return None
    try:
        x = float(text)
    except ValueError:
        if ',' in text and '.' in text:
            if text.rfind(',') > text.rfind('.'):   # 1.234,5 (kiểu VN/EU)
                text = text.replace('.', '').replace(',', '.')
            else:                                    # 1,234.5 (kiểu US)
                text = text.replace(',', '')
        elif ',' in text:
            parts = text.split(',')
            if len(parts) > 2 or len(parts[-1]) == 3:  # 1,234,567
                text = text.replace(',', '')
            else:                                      # 12,5
                text = text.replace(',', '.')
        elif text.count('.') > 1:                      # 1.234.567
            text = text.replace('.', '')
        try:
            x = float(text)
        except ValueError:
            return None
    return None if math.isnan(x) or math.isinf(x) else x


def _median(values):
    s = sorted(values)
    n = len(s)
    if n == 0:
        return None
    mid = n // 2
    return s[mid] if n % 2 else (s[mid - 1] + s[mid]) / 2.0


def _variance(values):
    n = len(values)
    if n < 2:
        return None
    m = math.fsum(values) / n
    return math.fsum((v - m) ** 2 for v in values) / (n - 1)


def aggregate(func, values, n_records, raw_values=None, grand_sum=None):
    """Áp dụng một hàm thống kê cho danh sách giá trị số của một nhóm."""
    if func == 'count':
        return n_records
    if func == 'count_values':
        return len(values)
    if func == 'count_distinct':
        src = raw_values if raw_values is not None else values
        return len(set(v for v in src if v is not None))
    if not values:
        return None
    if func == 'sum':
        return math.fsum(values)
    if func == 'mean':
        return math.fsum(values) / len(values)
    if func == 'median':
        return _median(values)
    if func == 'min':
        return min(values)
    if func == 'max':
        return max(values)
    if func == 'range':
        return max(values) - min(values)
    if func == 'variance':
        return _variance(values)
    if func == 'stdev':
        var = _variance(values)
        return math.sqrt(var) if var is not None else None
    if func == 'percent':
        if not grand_sum:
            return None
        return 100.0 * math.fsum(values) / grand_sum
    raise ValueError('Hàm thống kê không hợp lệ: {}'.format(func))


class StatsResult(object):
    def __init__(self, functions, category_label, value_label):
        self.functions = list(functions)
        self.category_label = category_label
        self.value_label = value_label
        self.rows = []             # [(tên nhóm, {func: giá trị})]
        self.total = {}            # {func: giá trị} trên toàn bộ dữ liệu
        self.n_records = 0
        self.n_non_numeric = 0     # số giá trị không chuyển được sang số
        self.groups = OrderedDict()  # tên nhóm -> dict(values, n, raw)

    def headers(self):
        return [self.category_label] + [FUNCTIONS[f] for f in self.functions]

    def table(self, include_total=True):
        data = [[cat] + [vals.get(f) for f in self.functions] for cat, vals in self.rows]
        if include_total:
            data.append(['TỔNG CỘNG'] + [self.total.get(f) for f in self.functions])
        return data

    def series(self, func):
        """(nhãn, giá trị) dùng để vẽ biểu đồ."""
        labels, values = [], []
        for cat, vals in self.rows:
            labels.append(str(cat))
            v = vals.get(func)
            values.append(v if v is not None else 0.0)
        return labels, values


def compute_statistics(categories, values, functions, category_label='Danh mục',
                       value_label='Giá trị', include_null_category=True,
                       sort_by='category', descending=False):
    """Thống kê `values` theo nhóm `categories`.

    :param categories: danh sách giá trị danh mục (có thể là tuple nếu nhóm theo
                       nhiều trường); None = không xác định.
    :param values: danh sách giá trị số liệu (có thể None nếu chỉ đếm).
    :param functions: danh sách mã hàm thống kê (khóa của FUNCTIONS).
    :param sort_by: 'category' | mã hàm (sắp xếp theo kết quả hàm đó).
    """
    if values is None:
        values = [None] * len(categories)
    if len(categories) != len(values):
        raise ValueError('Số phần tử danh mục và số liệu không bằng nhau')
    for f in functions:
        if f not in FUNCTIONS:
            raise ValueError('Hàm thống kê không hợp lệ: {}'.format(f))

    res = StatsResult(functions, category_label, value_label)
    all_values, all_raw = [], []
    for cat, raw in zip(categories, values):
        if cat is None or (isinstance(cat, str) and cat.strip() == ''):
            if not include_null_category:
                continue
            cat = NULL_CATEGORY
        elif isinstance(cat, tuple):
            cat = ' | '.join(NULL_CATEGORY if c is None else str(c) for c in cat)
        res.n_records += 1
        g = res.groups.setdefault(cat, {'values': [], 'n': 0, 'raw': []})
        g['n'] += 1
        num = to_number(raw)
        if raw is not None and num is None and str(raw).strip() != '':
            res.n_non_numeric += 1
        if num is not None:
            g['values'].append(num)
            all_values.append(num)
        g['raw'].append(raw)
        all_raw.append(raw)

    grand_sum = math.fsum(all_values) if all_values else None
    for cat, g in res.groups.items():
        res.rows.append((cat, {f: aggregate(f, g['values'], g['n'], g['raw'], grand_sum)
                               for f in functions}))
    res.total = {f: aggregate(f, all_values, res.n_records, all_raw, grand_sum)
                 for f in functions}

    def _sort_key_category(item):
        cat = item[0]
        num = to_number(cat)
        return (0, num, '') if num is not None else (1, 0, str(cat).casefold())

    if sort_by == 'category':
        res.rows.sort(key=_sort_key_category, reverse=descending)
    elif sort_by in functions:
        def _k(item):
            v = item[1].get(sort_by)
            return (v is not None, v if v is not None else 0)
        res.rows.sort(key=_k, reverse=descending)
    return res


def _close(a, b, rel=1e-9, abs_tol=1e-6):
    if a is None or b is None:
        return a is None and b is None
    return math.isclose(a, b, rel_tol=rel, abs_tol=abs_tol)


def verify_statistics(res):
    """Kiểm tra chéo kết quả thống kê. Trả về [(tên kiểm tra, đạt?, chi tiết)]."""
    checks = []
    groups = res.groups

    n_sum = sum(g['n'] for g in groups.values())
    checks.append(('Tổng số bản ghi các nhóm = số bản ghi đầu vào',
                   n_sum == res.n_records, '{} = {}'.format(n_sum, res.n_records)))

    all_vals = [v for g in groups.values() for v in g['values']]
    if all_vals:
        s_groups = math.fsum(math.fsum(g['values']) for g in groups.values() if g['values'])
        s_total = math.fsum(all_vals)
        checks.append(('Σ tổng các nhóm = tổng toàn bộ', _close(s_groups, s_total),
                       '{:,.4f} = {:,.4f}'.format(s_groups, s_total)))
        mn = min(min(g['values']) for g in groups.values() if g['values'])
        mx = max(max(g['values']) for g in groups.values() if g['values'])
        checks.append(('Min của các nhóm = min toàn bộ', _close(mn, min(all_vals)),
                       '{:,.4f} = {:,.4f}'.format(mn, min(all_vals))))
        checks.append(('Max của các nhóm = max toàn bộ', _close(mx, max(all_vals)),
                       '{:,.4f} = {:,.4f}'.format(mx, max(all_vals))))
        wmean = math.fsum(math.fsum(g['values']) for g in groups.values() if g['values']) \
            / sum(len(g['values']) for g in groups.values())
        tmean = s_total / len(all_vals)
        checks.append(('Trung bình có trọng số các nhóm = trung bình toàn bộ',
                       _close(wmean, tmean), '{:,.4f} = {:,.4f}'.format(wmean, tmean)))

    # Đối chiếu bảng kết quả với dòng tổng cộng
    for f in res.functions:
        col = [vals.get(f) for _, vals in res.rows]
        tot = res.total.get(f)
        nums = [c for c in col if c is not None]
        if f in ('count', 'count_values', 'sum') and nums:
            ok = _close(math.fsum(nums), tot)
            checks.append(('Cột "{}": Σ các nhóm = dòng tổng cộng'.format(FUNCTIONS[f]), ok,
                           '{:,.4f} = {}'.format(math.fsum(nums), _fmt(tot))))
        elif f == 'percent' and nums:
            ok = _close(math.fsum(nums), 100.0, abs_tol=1e-6)
            checks.append(('Cột tỷ lệ %: Σ các nhóm = 100%', ok,
                           '{:,.6f}%'.format(math.fsum(nums))))
        elif f == 'min' and nums:
            checks.append(('Cột min: min các nhóm = dòng tổng cộng', _close(min(nums), tot),
                           '{} = {}'.format(_fmt(min(nums)), _fmt(tot))))
        elif f == 'max' and nums:
            checks.append(('Cột max: max các nhóm = dòng tổng cộng', _close(max(nums), tot),
                           '{} = {}'.format(_fmt(max(nums)), _fmt(tot))))
    return checks


def _fmt(v):
    if v is None:
        return 'NULL'
    if isinstance(v, float):
        return '{:,.4f}'.format(v)
    return str(v)


def compare_with_reference(res, reference, functions=('count', 'sum', 'mean', 'min', 'max')):
    """So sánh kết quả với kết quả tham chiếu (vd. thuật toán Processing của QGIS).

    :param reference: {tên nhóm (str): {func: giá trị}}
    :return: (số ô khớp, tổng số ô so sánh, [mô tả sai khác])
    """
    ok, total, diffs = 0, 0, []
    for cat, vals in res.rows:
        ref = reference.get(str(cat))
        if ref is None:
            diffs.append('Nhóm "{}" không có trong kết quả tham chiếu'.format(cat))
            continue
        for f in functions:
            if f not in vals or f not in ref:
                continue
            total += 1
            a, b = vals[f], ref[f]
            if _close(a, b, rel=1e-6, abs_tol=1e-4):
                ok += 1
            else:
                diffs.append('Nhóm "{}", {}: {} ≠ {}'.format(cat, f, _fmt(a), _fmt(b)))
    return ok, total, diffs
