import agentHarnessLoop from '../../courses/examples/agent-harness-loop.json';
import grpoPostTrain from '../../courses/examples/grpo-post-train.json';
import gqaKvCache from '../../courses/examples/gqa-kv-cache.json';
import { RoadmapNode, RoadmapStage, StageId } from '../types/schema';

export const roadmapStages: RoadmapStage[] = [
  {
    id: 'transformer',
    index: 'STAGE 01',
    title: 'Transformer 核心架构',
    subtitle: '分词、位置编码、GQA 注意力与 MoE 稀疏路由手撕',
    accentColor: '#22d3ee',
    badgeClass: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
  },
  {
    id: 'pretrain',
    index: 'STAGE 02',
    title: '预训练与高效微调',
    subtitle: 'Causal LM 训练循环、SFT 多轮 Masking 与 LoRA 低秩分解',
    accentColor: '#60a5fa',
    badgeClass: 'text-blue-300 border-blue-500/30 bg-blue-500/10',
  },
  {
    id: 'rl',
    index: 'STAGE 03',
    title: '强化学习与后训练',
    subtitle: 'DPO、PPO/GAE、GRPO 组相对策略优化与 PRM 过程奖励',
    accentColor: '#a78bfa',
    badgeClass: 'text-violet-300 border-violet-500/30 bg-violet-500/10',
  },
  {
    id: 'agent',
    index: 'STAGE 04',
    title: 'Agent 核心机制手写',
    subtitle: 'ReAct 循环、分层记忆压缩、规划反思与多轮 Agentic RL',
    accentColor: '#34d399',
    badgeClass: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  },
  {
    id: 'harness',
    index: 'STAGE 05',
    title: 'Modern Agent Harness',
    subtitle: '对标 DSH / Claude Code：执行状态机、安全沙箱、MCP 与轨迹评测',
    accentColor: '#fbbf24',
    badgeClass: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  },
];

function createSkeletonNode(params: {
  id: string;
  stageId: StageId;
  order: number;
  title: string;
  subtitle: string;
  interviewHot?: boolean;
  prerequisites: string[];
  diagramKind?: 'tensor-flow' | 'rl-group' | 'harness-loop';
}): RoadmapNode {
  return {
    id: params.id,
    stageId: params.stageId,
    order: params.order,
    title: params.title,
    subtitle: params.subtitle,
    interviewHot: params.interviewHot ?? true,
    status: 'skeleton',
    prerequisites: params.prerequisites,
    diagramKind: params.diagramKind ?? 'tensor-flow',
    codeFilename: `${params.id.replace(/-/g, '_')}_scratch.py`,
    diagramSteps: [
      {
        id: 'step-1',
        badge: 'STEP 01',
        label: '输入张量 / 状态定义',
        summary: '【框架占位】此处展示输入数据结构、维度定义及核心超参，点击可联动右侧手写代码第 1~6 行。',
        tensorOrFormula: 'Input Shape: [Batch, SeqLen, HiddenDim]',
        codeRange: [1, 6],
      },
      {
        id: 'step-2',
        badge: 'STEP 02',
        label: '核心算子 / 状态变换',
        summary: '【框架占位】此处放置核心公式图解或数据流转节点，与右侧手撕主逻辑双向绑定。',
        tensorOrFormula: 'y = f_theta(x)  // 核心变换模块',
        codeRange: [8, 15],
      },
      {
        id: 'step-3',
        badge: 'STEP 03',
        label: '损失计算 / 闭环输出',
        summary: '【框架占位】此处展示输出校验、梯度回传或下一步状态转移，对应右侧代码末尾模块。',
        tensorOrFormula: 'Loss / NextState -> Verified Output',
        codeRange: [17, 23],
      },
    ],
    fromScratchCode: `import torch
import torch.nn as nn

# [Step 01] 输入张量与配置初始化（待填充具体章节内容）
class ScratchModule(nn.Module):
    def __init__(self, hidden_dim: int = 512):
        super().__init__()
        self.proj = nn.Linear(hidden_dim, hidden_dim, bias=False)

    # [Step 02] 核心算法前向手撕逻辑（点击左侧图式模块自动高亮此处）
    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # TODO: 填入纯白盒手写实现（不依赖高层封装库）
        h = self.proj(x)
        return h

# [Step 03] 最小可运行验证与形状断言
if __name__ == "__main__":
    x = torch.randn(2, 16, 512)
    model = ScratchModule(512)
    out = model(x)
    assert out.shape == (2, 16, 512)
    print(f"Verified shape: {out.shape}")`,
    interviewQuestions: [
      {
        question: `【面试高频槽位】${params.title} 相比传统方案解决了什么核心瓶颈？`,
        keyPoints: '在此填入复杂度对比、显存开销推导及手撕代码易错边界条件。',
      },
    ],
  };
}

export const roadmapNodes: RoadmapNode[] = [
  // ==================== STAGE 01: Transformer ====================
  createSkeletonNode({
    id: 'rope-pos',
    stageId: 'transformer',
    order: 1,
    title: 'RoPE 旋转位置编码',
    subtitle: '复数旋转内积推导与相对位置衰减性质',
    prerequisites: [],
  }),
  gqaKvCache as RoadmapNode,
  createSkeletonNode({
    id: 'rmsnorm-swiglu',
    stageId: 'transformer',
    order: 3,
    title: 'RMSNorm 与 SwiGLU',
    subtitle: 'Pre-Norm 梯度稳定性与门控前馈层参数量换算（8/3 d）',
    prerequisites: ['rope-pos'],
  }),
  createSkeletonNode({
    id: 'moe-routing',
    stageId: 'transformer',
    order: 4,
    title: 'MoE 稀疏专家与负载均衡',
    subtitle: 'Top-K 路由门控、Aux-free 偏置调节与共享专家实现',
    prerequisites: ['gqa-kv-cache', 'rmsnorm-swiglu'],
  }),

  // ==================== STAGE 02: Pretrain & SFT ====================
  createSkeletonNode({
    id: 'bpe-datapack',
    stageId: 'pretrain',
    order: 1,
    title: 'BPE 分词与 Sequence Packing',
    subtitle: '字节级 BPE 合并算法与 Block Attention Mask 防跨文档污染',
    prerequisites: ['gqa-kv-cache'],
  }),
  createSkeletonNode({
    id: 'pretrain-loop',
    stageId: 'pretrain',
    order: 2,
    title: 'Causal LM 预训练闭环',
    subtitle: 'Shift Logits 交叉熵、梯度累积、混合精度与 Cosine 退火',
    prerequisites: ['bpe-datapack', 'moe-routing'],
  }),
  createSkeletonNode({
    id: 'sft-loss-mask',
    stageId: 'pretrain',
    order: 3,
    title: 'SFT 多轮对话 Loss Masking',
    subtitle: 'Chat Template 编码与 -100 标签屏蔽 User/System 梯度',
    prerequisites: ['pretrain-loop'],
  }),
  createSkeletonNode({
    id: 'lora-scratch',
    stageId: 'pretrain',
    order: 4,
    title: 'LoRA / QLoRA 矩阵低秩微调',
    subtitle: '零初始化 B 矩阵原理、缩放系数 α/r 与推理无损合并权重',
    prerequisites: ['sft-loss-mask'],
  }),

  // ==================== STAGE 03: RL & Post-Training ====================
  createSkeletonNode({
    id: 'dpo-scratch',
    stageId: 'rl',
    order: 1,
    title: 'DPO 直接偏好优化手撕',
    subtitle: '隐式奖励推导与 Chosen/Rejected 序列对数概率比损失',
    prerequisites: ['sft-loss-mask'],
    diagramKind: 'rl-group',
  }),
  createSkeletonNode({
    id: 'ppo-gae',
    stageId: 'rl',
    order: 2,
    title: 'PPO 四模型与 GAE 优势估计',
    subtitle: 'Actor/Critic/Ref/RM 协同与广义优势估计反向递推实现',
    prerequisites: ['dpo-scratch'],
    diagramKind: 'rl-group',
  }),
  grpoPostTrain as RoadmapNode,
  createSkeletonNode({
    id: 'prm-rejection',
    stageId: 'rl',
    order: 4,
    title: 'PRM 过程奖励与拒绝采样',
    subtitle: 'Step-level 蒙特卡洛树标注与 Best-of-N / 轨迹蒸馏闭环',
    prerequisites: ['grpo-post-train'],
    diagramKind: 'rl-group',
  }),

  // ==================== STAGE 04: Agent From Scratch ====================
  createSkeletonNode({
    id: 'react-tool-parser',
    stageId: 'agent',
    order: 1,
    title: 'ReAct 状态机与原生工具解析',
    subtitle: '手写 Thought-Action-Observation 循环与结构化参数校验重试',
    prerequisites: ['sft-loss-mask'],
    diagramKind: 'harness-loop',
  }),
  createSkeletonNode({
    id: 'memory-compression',
    stageId: 'agent',
    order: 2,
    title: '分层 Memory 与上下文压缩',
    subtitle: '短期窗口裁剪、子任务轨迹折叠（Trajectory Folding）与经验检索',
    prerequisites: ['react-tool-parser'],
    diagramKind: 'harness-loop',
  }),
  createSkeletonNode({
    id: 'plan-reflect-guard',
    stageId: 'agent',
    order: 3,
    title: '规划反思与死循环熔断机制',
    subtitle: 'DAG 任务拆解、动作哈希环检测（Loop Guard）与降级兜底',
    prerequisites: ['memory-compression'],
    diagramKind: 'harness-loop',
  }),
  createSkeletonNode({
    id: 'multiturn-agent-rl',
    stageId: 'agent',
    order: 4,
    title: 'Multi-turn Agentic RL 实战',
    subtitle: '异步沙箱并行 Rollout 与多步稀疏奖励信用分配',
    prerequisites: ['grpo-post-train', 'plan-reflect-guard'],
    diagramKind: 'rl-group',
  }),

  // ==================== STAGE 05: Modern Agent Harness ====================
  agentHarnessLoop as RoadmapNode,
  createSkeletonNode({
    id: 'sandbox-self-heal',
    stageId: 'harness',
    order: 2,
    title: '安全沙箱与单测自愈闭环',
    subtitle: '进程/容器隔离执行、AST 静态校验与编译器反馈自动修 Bug',
    prerequisites: ['agent-harness-loop'],
    diagramKind: 'harness-loop',
  }),
  createSkeletonNode({
    id: 'mcp-from-scratch',
    stageId: 'harness',
    order: 3,
    title: 'MCP 协议客户端与服务端手写',
    subtitle: 'JSON-RPC 2.0 传输层、动态工具发现与大规模工具按需检索',
    prerequisites: ['agent-harness-loop'],
    diagramKind: 'harness-loop',
  }),
  createSkeletonNode({
    id: 'eval-harness-judge',
    stageId: 'harness',
    order: 4,
    title: 'Evaluation Harness 与轨迹归因',
    subtitle: '可复现实验基准、LLM-as-a-Judge 偏差消除与失败模式自动分类',
    prerequisites: ['multiturn-agent-rl', 'sandbox-self-heal'],
    diagramKind: 'harness-loop',
  }),
];
