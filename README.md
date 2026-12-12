# llm-learning

面向算法岗的中文教学网站。点选首页路线图上的阶段，可以查看对应的课程和规划中的主题。访客直接阅读，课程服务采用只读 API。

[打开学习路线](https://fish3737.github.io/llm-learning/) · [从零手写 Transformer](https://fish3737.github.io/llm-learning/courses/transformer/) · [直接学习多头注意力](https://fish3737.github.io/llm-learning/courses/transformer/#heads)

## 从零手写 Transformer

从「猫爱吃鱼」出发，跟随七节图解完成一个小型因果语言模型的前向传播与逐字生成。用上一步、下一步查看运算过程，图解中的代码随当前步骤高亮。每节末尾附有本节完整代码。动态图解使用配套 PyTorch 模型的真实中间值。

五阶段目录覆盖模型架构、预训练与微调、后训练、Agent 机制和工程评测。目前开放《从零手写 Transformer》七节课，GQA 与 KV Cache、GRPO、Agent Harness 等主题列在各阶段的「规划中」。

## 在本机运行

双击项目里的 `index.html` 会打开在线学习路线。在 Mac 上，安装好项目依赖后可双击 [打开教学网站.command](打开教学网站.command) 启动本地编辑版。

安装 Node.js 24 和 npm，在项目目录执行：

```bash
npm ci
npm run dev
```

打开[学习路线](http://localhost:4173/)或[因果自注意力课](http://localhost:4173/courses/transformer#attention)。在本机运行 `npm run dev` 时，可在课程页编辑讲解、图注和代码，保存后写回 `courses/`。正式部署只读。若更改模型的计算逻辑，请在安装 PyTorch 的环境运行 `python3 courses/transformer/build_trace.py` 更新演示数值，再重新构建。

## 部署

生产启动命令为 `npm ci && npm run build && npm start`。也可以运行容器：

```bash
docker build -t llm-academy .
docker run -d --name llm-academy --restart unless-stopped -p 4173:4173 llm-academy
```

服务默认监听 `0.0.0.0:4173`，支持 `HOST` 和 `PORT`。对外提供域名时，将 HTTPS 反向代理指向该端口。健康检查为 `/healthz`。Node 服务在内存中读取课程讲义、源码和演示数据。Worker 版本提供相同的课程 API、页面路由和源码下载，构建命令为 `npm run build:site`。

GitHub Pages 提供公开只读入口。每次推送到 `main`，GitHub Actions 运行 `npm run build:pages`，从同一份课程数据生成讲义和下载文件，并发布完整的交互界面。

Render 可使用仓库中的 [render.yaml](render.yaml) 创建免费 Web Service，通过 Docker 运行 Node 课程服务。

## 内容维护

- [路线目录](src/data/roadmapSkeleton.ts) 定义阶段、主题和已有示例。
- [课程讲义](courses/transformer/lesson.json) 提供七节讲解、图注和公式。
- [多头注意力示例](courses/transformer/multi_head_attention.py) 是第二节图解和节末代码使用的 PyTorch 源码。
- [完整模型](courses/transformer/tiny_transformer.py) 包含解码器的完整前向传播和贪心生成示例，可以在安装 PyTorch 的环境运行。
- [演示数据生成器](courses/transformer/build_trace.py) 使用相同模型和输入生成动画帧。调整模型后重新运行它，并核对讲解文字与代码锚点。

题库项目见 [LLM Lab](https://github.com/fish3737/llm-lab)。
