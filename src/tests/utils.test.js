import { describe, expect, test, vi } from 'vitest';
import { daysUntil, dueLabel, isOverdue, matchesDeadline, offsetDate, toISODate } from '../utils/date.js';
import { includesText, initials, percent, projectProgress, EMAIL_PATTERN, PASSWORD_RULES } from '../utils/helpers.js';
import { taskStats, statusBreakdown } from '../utils/analytics.js';
import { downloadCsv } from '../utils/exportCsv.js';

describe('date helpers', () => {
  test('daysUntil counts whole days relative to today', () => {
    expect(daysUntil(offsetDate(0))).toBe(0);
    expect(daysUntil(offsetDate(5))).toBe(5);
    expect(daysUntil(offsetDate(-3))).toBe(-3);
    expect(daysUntil(null)).toBeNull();
  });

  test('dueLabel describes deadlines for the task tables', () => {
    expect(dueLabel(offsetDate(0), 'Pending')).toBe('Due today');
    expect(dueLabel(offsetDate(1), 'Pending')).toBe('Due tomorrow');
    expect(dueLabel(offsetDate(4), 'Pending')).toBe('In 4 days');
    expect(dueLabel(offsetDate(-2), 'In Progress')).toBe('2d overdue');
  });

  test('isOverdue ignores completed tasks', () => {
    expect(isOverdue({ status: 'Pending', dueDate: offsetDate(-1) })).toBe(true);
    expect(isOverdue({ status: 'Completed', dueDate: offsetDate(-1) })).toBe(false);
    expect(isOverdue({ status: 'Pending', dueDate: offsetDate(1) })).toBe(false);
  });

  test('matchesDeadline powers the deadline filter', () => {
    expect(matchesDeadline(offsetDate(-1), 'overdue', 'Pending')).toBe(true);
    expect(matchesDeadline(offsetDate(3), 'week', 'Pending')).toBe(true);
    expect(matchesDeadline(offsetDate(12), 'week', 'Pending')).toBe(false);
    expect(matchesDeadline(offsetDate(12), 'all', 'Pending')).toBe(true);
  });

  test('toISODate formats as YYYY-MM-DD (the format the API uses)', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('general helpers', () => {
  test('percent, initials and text search', () => {
    expect(percent(1, 4)).toBe(25);
    expect(percent(1, 0)).toBe(0);
    expect(initials('Sarah Jane Mitchell')).toBe('SJ');
    expect(includesText('Website Redesign', '  redesign ')).toBe(true);
  });

  test('projectProgress = completed / total tasks of the project', () => {
    const tasks = [
      { projectId: 'p1', status: 'Completed' },
      { projectId: 'p1', status: 'Pending' },
      { projectId: 'p2', status: 'Completed' },
    ];
    expect(projectProgress({ id: 'p1', status: 'In Progress' }, tasks)).toBe(50);
    expect(projectProgress({ id: 'p9', status: 'Completed' }, tasks)).toBe(100);
  });

  test('client-side validation rules match the API rules', () => {
    expect(EMAIL_PATTERN.test('a@b.co')).toBe(true);
    expect(EMAIL_PATTERN.test('not-an-email')).toBe(false);
    const v = PASSWORD_RULES.validate;
    expect([v.upper('Passw0rd'), v.lower('Passw0rd'), v.number('Passw0rd')]).toEqual([true, true, true]);
    expect(v.number('Password')).not.toBe(true);
  });
});

describe('analytics', () => {
  test('taskStats summarises dashboard KPIs', () => {
    const tasks = [
      { status: 'Completed', dueDate: offsetDate(-5) },
      { status: 'In Progress', dueDate: offsetDate(-1) },
      { status: 'Pending', dueDate: offsetDate(3) },
      { status: 'Pending', dueDate: offsetDate(9) },
    ];
    expect(taskStats(tasks)).toEqual({ total: 4, completed: 1, inProgress: 1, pending: 2, open: 3, overdue: 1, completionRate: 25 });
    expect(statusBreakdown(tasks).find((s) => s.name === 'Pending').value).toBe(2);
  });
});

describe('CSV export', () => {
  test('starts with a UTF-8 byte-order mark and escapes values', async () => {
    let blob;
    vi.stubGlobal('URL', { createObjectURL: (b) => ((blob = b), 'blob:x'), revokeObjectURL: () => {} });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadCsv('report.csv', ['Title', 'Note'], [['Task "A"', 'x,y']]);
    // Check the raw bytes: Blob.text() would strip the BOM while decoding.
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes.slice(3))).toBe('Title,Note\n"Task ""A""","x,y"');
  });
});
