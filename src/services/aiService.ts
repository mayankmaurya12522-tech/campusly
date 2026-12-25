import type { CommunityPost, Message, StudyTask } from '../types/campus';

async function postAi<T>(endpoint: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export async function fetchServerStatus(): Promise<{
  aiConfigured: boolean;
  turnConfigured: boolean;
  vapidConfigured: boolean;
}> {
  const res = await fetch('/api/status');
  if (!res.ok) return { aiConfigured: false, turnConfigured: false, vapidConfigured: false };
  return res.json();
}

export async function summarizeChat(chatName: string, messages: Message[]): Promise<string> {
  const res = await postAi<{ result: string }>('/api/ai/summarize-chat', {
    chatName,
    messages: messages.slice(-60).map((m) => ({ senderName: m.senderName, text: m.text })),
  });
  return res.result;
}

export async function summarizeNotes(title: string, content: string): Promise<string> {
  const res = await postAi<{ result: string }>('/api/ai/summarize-notes', { title, content });
  return res.result;
}

export async function generateStudyQuestions(
  content: string,
  count = 5
): Promise<Array<{ question: string; answer: string; difficulty: string }>> {
  const res = await postAi<{
    questions: Array<{ question: string; answer: string; difficulty: string }>;
  }>('/api/ai/study-questions', { content, count });
  return res.questions;
}

export async function explainTopic(topic: string, level = 'undergraduate'): Promise<string> {
  const res = await postAi<{ result: string }>('/api/ai/explain', { topic, level });
  return res.result;
}

export async function translateMessage(text: string, targetLanguage: string): Promise<string> {
  const res = await postAi<{ result: string }>('/api/ai/translate', { text, targetLanguage });
  return res.result;
}

export async function getSmartReplies(lastMessage: string, context: string): Promise<string[]> {
  const res = await postAi<{ replies: string[] }>('/api/ai/smart-replies', {
    lastMessage,
    context,
  });
  return res.replies;
}

export async function searchCampusNaturalLanguage(
  query: string,
  posts: CommunityPost[]
): Promise<{ answer: string; matchedIds: string[] }> {
  return postAi<{ answer: string; matchedIds: string[] }>('/api/ai/search-campus', {
    query,
    posts: posts.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      body: p.body,
    })),
  });
}

export async function extractStudyTasks(content: string): Promise<StudyTask[]> {
  const res = await postAi<{
    tasks: Array<{ title: string; due: string; priority: string }>;
  }>('/api/ai/study-tasks', { content });
  return res.tasks.map((t, idx) => ({
    id: `task_${Date.now()}_${idx}`,
    title: t.title,
    due: t.due,
    priority: t.priority,
    completed: false,
  }));
}
