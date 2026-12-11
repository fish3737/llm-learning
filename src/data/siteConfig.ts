export const siteConfig = {
  // 个人作品集主站配置（部署在 username.github.io）
  author: {
    name: 'Your Name',
    handle: '@your-github-id',
    roleTitle: 'LLM & Agent Algorithm Engineer',
    focusTags: ['Post-Training & RLVR', 'Multi-Turn Agentic RL', 'Agent Harness & Sandbox', 'LLM From Scratch'],
    bio: '专注于大模型后训练对齐（DPO / GRPO）、多步工具调用强化学习与高可靠 Agent Harness 系统构建。主张用极简白盒代码与可视化图式拆解前沿算法黑盒。',
    githubUrl: 'https://github.com/your-username',
    portfolioRepoUrl: 'https://github.com/your-username/your-username.github.io',
    email: 'mailto:your.email@example.com',
    scholarUrl: '#',
    resumeUrl: '#',
  },

  // 独立冲 Star 开源教学子站配置（独立建仓如 username/nano-algo-map，自动挂载在同域名子路径）
  starRepo: {
    projectName: 'NanoAlgoMap',
    chineseTitle: '图式 + 从零手撕 LLM & Agent 算法全景图谱',
    slogan: '把架构图式与纯 PyTorch / Python 手写代码放在同一屏幕双向联动，覆盖大厂算法岗核心考点。',
    repoName: 'your-username/nano-algo-map',
    repoUrl: 'https://github.com/your-username/nano-algo-map',
    starBadgeText: 'Star on GitHub',
    mountPath: '/nano-algo-map/',
  },
};
