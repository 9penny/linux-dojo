/// <reference types="vite/client" />

import filesystem from '../../notes/dojo-01-filesystem.md?raw';
import fileOperations from '../../notes/dojo-02-file-operations.md?raw';
import terminalEditors from '../../notes/dojo-03-terminal-editors.md?raw';
import shellExpansion from '../../notes/dojo-04-shell-expansion.md?raw';
import streamsAndPipelines from '../../notes/dojo-05-streams-and-pipelines.md?raw';
import searchAndLogs from '../../notes/dojo-06-search-and-logs.md?raw';
import permissionsAndEnvironment from '../../notes/dojo-07-permissions-and-environment.md?raw';
import processesAndTroubleshooting from '../../notes/dojo-08-processes-and-troubleshooting.md?raw';
import networkSshAndGit from '../../notes/dojo-09-network-ssh-and-git.md?raw';
import modernWorkflows from '../../notes/dojo-10-modern-workflows.md?raw';
import { CHAPTERS } from './curriculum';

const chapterMarkdown = new Map([
  [1, filesystem],
  [2, fileOperations],
  [3, terminalEditors],
  [4, shellExpansion],
  [5, streamsAndPipelines],
  [6, searchAndLogs],
  [7, permissionsAndEnvironment],
  [8, processesAndTroubleshooting],
  [9, networkSshAndGit],
  [10, modernWorkflows],
]);

export const STUDY_NOTES = CHAPTERS.flatMap((chapter) => {
  const markdown = chapterMarkdown.get(chapter.id);
  if (!markdown) return [];

  const sections = Array.from(markdown.matchAll(/^## (\d+-\d+) (.+)$/gm), ([, id, heading]) => ({
    id,
    label: chapter.levels.find((level) => level.id === id)?.subtitle ?? heading,
  }));
  return [{ chapter, markdown, sections }];
});

export function getDefaultNoteChapters(completedIds: ReadonlySet<string>): number[] {
  return STUDY_NOTES.filter(({ chapter }) => (
    chapter.status === 'playable' && chapter.levels.length > 0 &&
    chapter.levels.every(({ id }) => completedIds.has(id))
  )).map(({ chapter }) => chapter.id);
}

export function buildNotesMarkdown(chapterIds: ReadonlySet<number>): string {
  const sections = STUDY_NOTES.filter(({ chapter }) => chapterIds.has(chapter.id)).map(
    ({ chapter, markdown }) => `## ${chapter.title}\n\n${markdown.trim().replace(/^## /gm, '### ')}`,
  );
  return ['# Linux Dojo · 学习笔记', ...sections].join('\n\n') + '\n';
}
