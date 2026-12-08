import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './curriculum';
import { buildNotesMarkdown, getDefaultNoteChapters, STUDY_NOTES } from './studyNotes';

describe('study notes', () => {
  it('has a navigable section for every planned and playable level', () => {
    expect(STUDY_NOTES.map(({ chapter }) => chapter.id)).toEqual(CHAPTERS.map(({ id }) => id));

    for (const { chapter, markdown, sections } of STUDY_NOTES) {
      const expectedIds = Array.from({ length: chapter.levelCount }, (_, index) => `${chapter.id}-${index + 1}`);
      const ids = [...markdown.matchAll(/^## (\d+-\d+) /gm)].map((match) => match[1]);
      expect(ids).toEqual(expectedIds);
      expect(sections.map(({ id }) => id)).toEqual(expectedIds);
    }
  });

  it('preselects chapters only when every level is completed', () => {
    const completed = new Set(CHAPTERS[0].levels.map(({ id }) => id));
    completed.add(CHAPTERS[1].levels[0].id);

    expect(getDefaultNoteChapters(completed)).toEqual([1]);
    expect(getDefaultNoteChapters(new Set())).toEqual([]);
    expect(getDefaultNoteChapters(new Set(CHAPTERS.flatMap(({ levels }) => levels.map(({ id }) => id)))))
      .toEqual(CHAPTERS.filter(({ status }) => status === 'playable').map(({ id }) => id));
  });

  it('exports the complete selected notes in curriculum order', () => {
    const markdown = buildNotesMarkdown(new Set([3, 1, 10]));
    expect(markdown).toContain('# Linux Dojo · 学习笔记');
    const [first, second, third] = STUDY_NOTES;
    const last = STUDY_NOTES.at(-1)!;
    expect(last.chapter.id).toBe(10);
    for (const note of [first, third, last]) {
      expect(markdown).toContain(`## ${note.chapter.title}\n\n`);
      expect(markdown).toContain(note.markdown.trim().replace(/^## /gm, '### '));
    }
    expect(markdown).not.toContain(second.chapter.title);
    expect(markdown.indexOf(first.chapter.title)).toBeLessThan(markdown.indexOf(third.chapter.title));
    expect(markdown.indexOf(third.chapter.title)).toBeLessThan(markdown.indexOf(last.chapter.title));
  });
});
