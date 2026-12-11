export type StageId = 'transformer' | 'pretrain' | 'rl' | 'agent' | 'harness';

export interface DiagramStep {
  id: string;
  label: string;
  badge: string;
  summary: string;
  tensorOrFormula: string;
  /** 对应右侧手写代码的高亮起止行号（1-indexed，包含首尾） */
  codeRange: [number, number];
}

export interface InterviewQA {
  question: string;
  keyPoints: string;
}

export interface RoadmapNode {
  id: string;
  stageId: StageId;
  order: number;
  title: string;
  subtitle: string;
  interviewHot: boolean;
  status: 'demo-ready' | 'skeleton';
  prerequisites: string[];
  /** 图式布局类型：支持流水线张量图、组采样对比图、状态机闭环图 */
  diagramKind: 'tensor-flow' | 'rl-group' | 'harness-loop';
  diagramSteps: DiagramStep[];
  codeFilename: string;
  fromScratchCode: string;
  interviewQuestions: InterviewQA[];
}

export interface RoadmapStage {
  id: StageId;
  index: string;
  title: string;
  subtitle: string;
  accentColor: string;
  badgeClass: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  category: string;
  tagline: string;
  metrics: string[];
  techStack: string[];
  repoUrl: string;
  starsLabel: string;
  linkedMapNodeId?: string;
}
