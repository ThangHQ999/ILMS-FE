import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterCourseConcepts,
  normalizeConceptSearch,
} from '@/lib/course-concepts';

const SAMPLE_CONCEPTS = [
  { canonicalCode: 'DSA_TREE_TRAVERSAL', label: 'Duyệt cây nhị phân' },
  { canonicalCode: 'DSA_BST', label: 'Cây nhị phân tìm kiếm (BST)' },
  { canonicalCode: 'DSA_GRAPH_BFS', label: 'Thuật toán duyệt đồ thị BFS' },
  { canonicalCode: 'BST_DELETE', label: 'Xóa nút trên cây BST' },
] as const;

test('normalizeConceptSearch strips Vietnamese diacritics and handles d/D stroke', () => {
  assert.equal(normalizeConceptSearch('  Đồ thị Cây nhị phân  '), 'do thi cay nhi phan');
  assert.equal(normalizeConceptSearch('ĐỊNH LÝ'), 'dinh ly');
});

test('filterCourseConcepts returns all remaining concepts when query is blank', () => {
  const excluded = new Set(['dsa_bst']);
  const results = filterCourseConcepts(SAMPLE_CONCEPTS, '   ', excluded);
  assert.deepEqual(
    results.map((item) => item.canonicalCode),
    ['DSA_TREE_TRAVERSAL', 'DSA_GRAPH_BFS', 'BST_DELETE'],
  );
});

test('filterCourseConcepts matches accent-insensitively on label and canonicalCode', () => {
  const byVietnameseLabel = filterCourseConcepts(SAMPLE_CONCEPTS, 'do thi');
  assert.deepEqual(
    byVietnameseLabel.map((item) => item.canonicalCode),
    ['DSA_GRAPH_BFS'],
  );

  const byCode = filterCourseConcepts(SAMPLE_CONCEPTS, 'dsa_tree');
  assert.deepEqual(
    byCode.map((item) => item.canonicalCode),
    ['DSA_TREE_TRAVERSAL'],
  );
});

test('filterCourseConcepts ranks prefix matches before mid-string matches', () => {
  const results = filterCourseConcepts(SAMPLE_CONCEPTS, 'bst');
  assert.deepEqual(
    results.map((item) => item.canonicalCode),
    ['BST_DELETE', 'DSA_BST'],
  );
});
