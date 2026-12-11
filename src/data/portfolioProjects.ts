import { PortfolioProject } from '../types/schema';

export const portfolioProjects: PortfolioProject[] = [
  {
    id: 'nano-agent-rl',
    title: 'Nano-Agent-RL：多轮工具交互强化学习训练框架',
    category: 'Agentic RL / Post-Training',
    tagline: '[项目槽位 01] 基于异步沙箱 Rollout 与 Multi-turn GRPO 的轻量级 Agent 强化学习底座，实现 Observation Loss Masking 与可验证奖励闭环。',
    metrics: ['工具调用成功率 +XX%', '死循环率 -XX%', '~1,500 行纯白盒实现'],
    techStack: ['PyTorch', 'GRPO / DAPO', 'vLLM Async Rollout', 'RLVR Verifier'],
    repoUrl: 'https://github.com/your-username/nano-agent-rl',
    starsLabel: '旗舰代表作',
    linkedMapNodeId: 'grpo-post-train',
  },
  {
    id: 'nano-harness',
    title: 'Nano-Harness：自进化 Coding & Research Agent 运行时',
    category: 'Agent Harness / Context Engineering',
    tagline: '[项目槽位 02] 对标 Claude Code / DSH 架构，从零实现动态上下文折叠压缩、MCP 协议挂载、沙箱执行自愈与轨迹细粒度归因评测。',
    metrics: ['长程 Token 消耗 -XX%', 'SWE / GAIA 子集 +XX%', '内置轨迹评测器'],
    techStack: ['Python', 'State Machine', 'Context Compaction', 'MCP Sandbox'],
    repoUrl: 'https://github.com/your-username/nano-harness',
    starsLabel: '核心工程底座',
    linkedMapNodeId: 'agent-harness-loop',
  },
  {
    id: 'minimind-engine',
    title: 'Mini-LLM-Scratch：单卡走通预训练 → SFT → DPO → 推理加速',
    category: 'LLM Architecture & Systems',
    tagline: '[项目槽位 03] 从零手写 RoPE、GQA、SwiGLU、KV Cache 与 Paged 显存管理，配套完整训练与量化推理对比实验。',
    metrics: ['单卡 2h 复现全链路', 'KV Cache 吞吐 3.4x', '零黑盒依赖'],
    techStack: ['PyTorch', 'GQA & RoPE', 'KV Cache', 'LoRA / DPO'],
    repoUrl: 'https://github.com/your-username/mini-llm-scratch',
    starsLabel: '基础架构功底',
    linkedMapNodeId: 'gqa-kv-cache',
  },
];
