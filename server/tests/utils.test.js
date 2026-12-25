const { toCsv } = require('../utils/csv');
const { studentStatus, escapeRegex, paging } = require('../utils/status');

describe('studentStatus', () => {
  const future = { dueDate: new Date(Date.now() + 86400000) };
  const past = { dueDate: new Date(Date.now() - 86400000) };
  test('pending when not submitted and not due', () => expect(studentStatus(future, null)).toBe('pending'));
  test('overdue when not submitted and past due', () => expect(studentStatus(past, null)).toBe('overdue'));
  test('submitted when no marks', () => expect(studentStatus(past, { marks: null })).toBe('submitted'));
  test('graded when marks exist (including 0)', () => expect(studentStatus(past, { marks: 0 })).toBe('graded'));
});

describe('toCsv', () => {
  const cols = [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }];
  test('escapes commas, quotes and newlines', () => {
    const out = toCsv(cols, [{ a: 'x,y', b: 'say "hi"\nnow' }]);
    expect(out).toContain('"x,y","say ""hi""\nnow"');
  });
  test('neutralises spreadsheet formulas', () => {
    expect(toCsv(cols, [{ a: '=SUM(A1)', b: '@cmd' }])).toContain("'=SUM(A1),'@cmd");
  });
});

describe('helpers', () => {
  test('escapeRegex', () => expect(escapeRegex('a.b*c')).toBe('a\\.b\\*c'));
  test('paging clamps values', () => {
    expect(paging({ page: '-4', limit: '999' })).toEqual({ page: 1, limit: 50, skip: 0 });
    expect(paging({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, skip: 20 });
  });
});
