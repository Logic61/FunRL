# FunRL · 强化学习与演化实验图鉴

[打开图鉴](https://logic61.github.io/FunRL/) · [家电相扑](https://logic61.github.io/FunRL/sumo/web/index.html) · [家电大逃亡](https://logic61.github.io/FunRL/appliances/web/index.html) · [步态观察室](https://logic61.github.io/FunRL/evo4_graph/web/gaits.html) · [猜硬币](https://logic61.github.io/FunRL/runs/coordination/coin/) · [演化岛](https://logic61.github.io/FunRL/evolution/web/island.html)

[肌肉工会](https://logic61.github.io/FunRL/society.html#union) · [肌肉投票](https://logic61.github.io/FunRL/society.html#vote) · [工资传信](https://logic61.github.io/FunRL/society.html#wage)

网页收录 17 个交互页面和 9 篇实验记录。原始训练工作区单独保管。这个仓库提供静态回放、浏览器模拟器、部分测量数据和整理脚本。

肌肉实验使用原工作区的模型重放 9 组同起点对照，共 27 条轨迹。每个画面为 MuJoCo 几何体的侧面投影。可在原工作区中用其 Python 环境执行 `python pages/export_society.py` 重新导出，脚本检查模型摘要与逐局位移，不训练模型。

| 主题 | 观察方法 |
| --- | --- |
| 多智能体 | 交换两条腿的策略，查看 8 × 8 配对矩阵。暂停在第 3 秒，对比中途换腿的三条轨迹。 |
| 身体演化 | 观察轮轴、软体和图结构。调换种子，对比允许头部触地前后的步态。 |
| 学习与生态 | 切换控制器，查看扰动后的表现。生态缸支持实时干预和本地存档。 |

单局回放用于观察动作。训练种子、起点数、测试时间和统计口径见各页说明。首页展示种子 104 的单个个体，全程 6.4 秒，腾空和净转动跳过首秒。演化搜索、强化学习和实时生态模拟采用不同方法，分数不可直接横比。

## 本地查看

无需安装训练环境。在仓库根目录执行 `python -m http.server 8080 --bind 127.0.0.1 --directory docs`，访问 [本地站点](http://127.0.0.1:8080/)。双腿回放需要 WebGL。GitHub Pages 从 main 分支的 /docs 目录发布。

## 核验与更新

- 用 Node.js 22 和 `npm ci` 安装整理与测试工具。`node links.mjs` 检查站内引用。
- 启动上述静态服务，运行 `node check.mjs http://127.0.0.1:8080/` 做桌面和手机检查。使用本机 Chrome，可设置环境变量 `CHROME` 指定可执行文件。
- 只有更新原始导出时才需要完整 FunRL 工作区。用 `node build.mjs <FunRL工作区路径>` 重新整理实验页和数据，默认使用上一级目录。不会运行训练。核对首页数字、报告及文件差异后再发布。
- 第三方组件许可随分发文件保留，参见 [Three.js](docs/web/LICENSE)、[Planck](docs/evolution/web/vendor/planck-LICENSE.txt) 和 [Tabler](docs/evo4_graph/web/tabler-LICENSE.txt)。
