/// <reference types="vite/client" />

import filesystem from '../../notes/dojo-01-filesystem.md?raw';
import fileOperations from '../../notes/dojo-02-file-operations.md?raw';
import terminalEditors from '../../notes/dojo-03-terminal-editors.md?raw';
import { CHAPTERS } from './curriculum';

const chapterMarkdown = new Map([
  [1, filesystem],
  [2, fileOperations],
  [3, terminalEditors],
]);

export const STUDY_NOTES = CHAPTERS.flatMap((chapter) => {
  const markdown = chapterMarkdown.get(chapter.id);
  return chapter.status === 'playable' && markdown ? [{ chapter, markdown }] : [];
});

export function getDefaultNoteChapters(completedIds: ReadonlySet<string>): number[] {
  return STUDY_NOTES.filter(({ chapter }) =>
    chapter.levels.every(({ id }) => completedIds.has(id)),
  ).map(({ chapter }) => chapter.id);
}

export function buildNotesMarkdown(chapterIds: ReadonlySet<number>): string {
  const sections = STUDY_NOTES.filter(({ chapter }) => chapterIds.has(chapter.id)).map(
    ({ chapter, markdown }) => `## ${chapter.title}\n\n${markdown.trim().replace(/^## /gm, '### ')}`,
  );
  return ['# Linux Dojo · 学习笔记', ...sections].join('\n\n') + '\n';
}
