import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './curriculum';
import { buildNotesMarkdown, getDefaultNoteChapters, STUDY_NOTES } from './studyNotes';

describe('study notes', () => {
  it('covers every playable level in order and leaves out preview chapters', () => {
    const playable = CHAPTERS.filter((chapter) => chapter.status === 'playable');
    expect(STUDY_NOTES.map(({ chapter }) => chapter.id)).toEqual(playable.map(({ id }) => id));

    for (const { chapter, markdown } of STUDY_NOTES) {
      const ids = [...markdown.matchAll(/^## (\d+-\d+) /gm)].map((match) => match[1]);
      expect(ids).toEqual(chapter.levels.map(({ id }) => id));
    }
  });

  it('preselects chapters only when every level is completed', () => {
    const completed = new Set(CHAPTERS[0].levels.map(({ id }) => id));
    completed.add(CHAPTERS[1].levels[0].id);

    expect(getDefaultNoteChapters(completed)).toEqual([1]);
    expect(getDefaultNoteChapters(new Set())).toEqual([]);
  });

  it('exports the complete selected notes in curriculum order', () => {
    const markdown = buildNotesMarkdown(new Set([3, 1]));
    expect(markdown).toContain('# Linux Dojo · 学习笔记');
    const [first, second, third] = STUDY_NOTES;
    for (const note of [first, third]) {
      expect(markdown).toContain(`## ${note.chapter.title}\n\n`);
      expect(markdown).toContain(note.markdown.trim().replace(/^## /gm, '### '));
    }
    expect(markdown).not.toContain(second.chapter.title);
    expect(markdown.indexOf(first.chapter.title)).toBeLessThan(markdown.indexOf(third.chapter.title));
  });
});
