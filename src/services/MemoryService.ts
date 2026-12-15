import type { MemoryCategory, MemoryItem, Project } from '../types/nexus';
import { createSafeId } from './AgentService';

export interface MemoryDraft {
  projectId: string;
  category: MemoryCategory;
  title: string;
  content: string;
  sourceAgent?: string;
}

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  objective: 'Objective',
  requirement: 'Requirement',
  decision: 'Decision',
  document: 'Document',
  completed_task: 'Completed Task',
  agent_output: 'Agent Output',
};

export const MemoryService = {
  validateDraft(draft: MemoryDraft): string | null {
    if (!draft.projectId.trim()) {
      return 'Select a project to store this memory item.';
    }
    if (!draft.title.trim() || draft.title.trim().length > 200) {
      return 'Memory title is required (max 200 characters).';
    }
    if (!draft.content.trim() || draft.content.trim().length > 16000) {
      return 'Memory content is required (max 16,000 characters).';
    }
    return null;
  },

  createMemoryItem(ownerId: string, draft: MemoryDraft): MemoryItem {
    const now = new Date().toISOString();
    return {
      id: createSafeId('mem'),
      ownerId,
      projectId: draft.projectId,
      category: draft.category,
      title: draft.title.trim().slice(0, 200),
      content: draft.content.trim().slice(0, 16000),
      sourceAgent: draft.sourceAgent?.trim().slice(0, 120) || 'Operator',
      createdAt: now,
      updatedAt: now,
    };
  },

  getProjectMemory(memoryItems: MemoryItem[], projectId: string): MemoryItem[] {
    return memoryItems
      .filter((item) => item.projectId === projectId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  buildProjectContextPrompt(project: Project | undefined, memoryItems: MemoryItem[]): string {
    if (!project) return '';
    const scoped = this.getProjectMemory(memoryItems, project.id).slice(0, 10);
    const lines = [
      `Project: ${project.name}`,
      `Primary Objective: ${project.objective}`,
    ];
    if (scoped.length > 0) {
      lines.push('', 'Recorded Project Memory:');
      for (const item of scoped) {
        lines.push(
          `- [${MEMORY_CATEGORY_LABELS[item.category]}] ${item.title}: ${item.content.slice(0, 500)}`
        );
      }
    }
    return lines.join('\n').slice(0, 5800);
  },
};
