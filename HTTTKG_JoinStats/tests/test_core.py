# -*- coding: utf-8 -*-
"""
Kiểm thử đơn vị cho lõi thuật toán (không cần QGIS):
    python -m unittest discover -s tests -v
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'join_stats'))

from core.join_engine import (join_pairs, normalize_key, output_field_names,  # noqa: E402
                              suggest_key_pairs, HOW_INNER, HOW_LEFT, REL_ONE_TO_MANY)
from core.stats_engine import (compute_statistics, verify_statistics, to_number,  # noqa: E402
                               compare_with_reference, NULL_CATEGORY)


class TestNormalize(unittest.TestCase):
    def test_numeric_codes(self):
        self.assertEqual(normalize_key('00004'), normalize_key(4))
        self.assertEqual(normalize_key('7.0'), normalize_key(7))
        self.assertEqual(normalize_key(7.0), '7')
        self.assertNotEqual(normalize_key('00004', numeric=False), normalize_key(4, numeric=False))

    def test_text(self):
        self.assertEqual(normalize_key('  Ba Đình '), normalize_key('ba đình'))
        self.assertIsNone(normalize_key('   '))
        self.assertIsNone(normalize_key(None))
        self.assertIsNone(normalize_key(float('nan')))
        self.assertNotEqual(normalize_key('Đống Đa'), normalize_key('Dong Da'))
        self.assertEqual(normalize_key('Đống Đa', accent_insensitive=True),
                         normalize_key('dong da', accent_insensitive=True))
        self.assertNotEqual(normalize_key('ABC', case_sensitive=True), normalize_key('abc', case_sensitive=True))


class TestJoin(unittest.TestCase):
    T = ['P01', 'P02', 'P03', None]
    B = ['p01', 'P02', 'P02', 'P99', '']

    def test_left_one_to_one(self):
        r = join_pairs(self.T, self.B, how=HOW_LEFT)
        self.assertEqual(r.pairs, [(0, 0), (1, 1), (2, None), (3, None)])
        self.assertEqual(r.matched_target, [0, 1])
        self.assertEqual(r.unmatched_target, [2, 3])
        self.assertEqual(r.unmatched_table, [3])
        self.assertEqual(r.null_target, [3])
        self.assertEqual(r.null_table, [4])
        self.assertEqual(r.duplicate_keys, {'p02': 2})
        self.assertAlmostEqual(r.match_rate, 50.0)

    def test_inner_one_to_many(self):
        r = join_pairs(self.T, self.B, how=HOW_INNER, relation=REL_ONE_TO_MANY)
        self.assertEqual(r.pairs, [(0, 0), (1, 1), (1, 2)])
        self.assertEqual(r.matched_flags(), [True, True, True])
        self.assertTrue(any('KIỂU LIÊN KẾT' in s for s in r.summary_lines(self.T, self.B)))

    def test_field_names(self):
        self.assertEqual(output_field_names(['ma', 'ten'], ['ma', 'dan_so', 'MA']),
                         ['ma_2', 'dan_so', 'MA_3'])
        self.assertEqual(output_field_names(['ma'], ['ma'], 'ds_'), ['ds_ma'])

    def test_suggest(self):
        t = {'ma_px': ['00001', '00002', '00003'], 'ten': ['A', 'B', 'C']}
        b = {'ma': [1, 2, 3, 4], 'ds': [100, 200, 300, 400]}
        best = suggest_key_pairs(t, b)[0]
        self.assertEqual(best[:3], ('ma_px', 'ma', 3))


class TestStats(unittest.TestCase):
    cats = ['A', 'A', 'B', 'B', 'B', None]
    vals = [10, 20, 1, 2, None, 5]

    def test_basic(self):
        r = compute_statistics(self.cats, self.vals,
                               ['count', 'count_values', 'sum', 'mean', 'median', 'min', 'max',
                                'range', 'stdev', 'variance', 'percent', 'count_distinct'])
        rows = dict(r.rows)
        self.assertEqual(rows['A']['count'], 2)
        self.assertEqual(rows['A']['sum'], 30)
        self.assertEqual(rows['B']['count'], 3)
        self.assertEqual(rows['B']['count_values'], 2)
        self.assertEqual(rows['B']['mean'], 1.5)
        self.assertEqual(rows[NULL_CATEGORY]['sum'], 5)
        self.assertAlmostEqual(rows['A']['stdev'], 7.0710678, places=6)
        self.assertEqual(r.total['sum'], 38)
        self.assertEqual(r.total['count'], 6)
        self.assertAlmostEqual(sum(v['percent'] for _, v in r.rows), 100.0)
        self.assertTrue(all(ok for _, ok, _ in verify_statistics(r)))

    def test_exclude_null_and_sort(self):
        r = compute_statistics(self.cats, self.vals, ['sum'], include_null_category=False,
                               sort_by='sum', descending=True)
        self.assertEqual([c for c, _ in r.rows], ['A', 'B'])
        self.assertEqual(r.total['sum'], 33)

    def test_multi_category(self):
        r = compute_statistics([('X', 1), ('X', 1), ('Y', None)], [1, 2, 3], ['sum'])
        self.assertEqual(dict(r.rows)['X | 1']['sum'], 3)
        self.assertIn('Y | ' + NULL_CATEGORY, dict(r.rows))

    def test_to_number(self):
        self.assertEqual(to_number('1.234.567'), 1234567)
        self.assertEqual(to_number('1,234,567'), 1234567)
        self.assertEqual(to_number('12,5'), 12.5)
        self.assertEqual(to_number('1.234,5'), 1234.5)
        self.assertEqual(to_number('1 234'), 1234)
        self.assertIsNone(to_number('abc'))
        self.assertIsNone(to_number(''))

    def test_compare_reference(self):
        r = compute_statistics(['A', 'A', 'B'], [1, 3, 5], ['sum', 'mean'])
        ok, total, diffs = compare_with_reference(r, {'A': {'sum': 4, 'mean': 2},
                                                      'B': {'sum': 5, 'mean': 5}})
        self.assertEqual((ok, total, diffs), (4, 4, []))
        ok, total, diffs = compare_with_reference(r, {'A': {'sum': 4.5}, 'B': {'sum': 5}})
        self.assertEqual(ok, 1)
        self.assertEqual(len(diffs), 1)

    def test_non_numeric_counted(self):
        r = compute_statistics(['A', 'A'], ['x', '3'], ['sum'])
        self.assertEqual(r.n_non_numeric, 1)
        self.assertEqual(r.total['sum'], 3)


if __name__ == '__main__':
    unittest.main()
