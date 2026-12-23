# AGENTS.md — 琥珀湾 · AmberCove 协作与防覆盖规则

本文件约束所有参与「琥珀湾 · AmberCove」精修的 AI 会话 / 协作窗口。
**任何模型在修改代码前，必须先阅读 `STYLE_SPEC.md`，并遵守以下 Git 与职责边界规则。**

---

## 1. 保护主分支

- **禁止直接在 `main` 分支上修改代码。**
- `main` 只接受经过验收的合并；任何提交、格式化、临时调试都不要落在 `main` 上。
- 开始任务前先确认当前分支：

```bash
git branch --show-current        # 必须是 feat/<任务名>，不能是 main
git status --short               # 确认没有把无关文件带进本次提交
```

- 如果当前在 `main`，先切分支再动手（见下一节）。

---

## 2. 分支与工作树隔离

### 2.1 每个独立精修任务一个分支

每次独立任务（例如只修灯塔、只修海面、只修角色）都必须：

1. 先同步最新的 `main`；
2. 从最新 `main` 切出 `feat/<任务名>` 分支；
3. 只在该分支内提交。

```bash
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c feat/lighthouse-polish main
```

分支命名使用小写短横线，建议：`feat/lighthouse-polish`、`feat/harbor-water`、`feat/characters-idle`、`fix/roof-seam`。

### 2.2 多窗口并行必须使用 `git worktree`

多个 AI 窗口同时工作时，**不要共享同一个工作目录**，使用 `git worktree add` 为每个任务分配独立目录，避免互相覆盖未提交改动：

```bash
# 在项目根目录执行：为任务创建独立工作树
git worktree add ../AmberCove-lighthouse -b feat/lighthouse-polish main

# 其他窗口在各自目录中工作
cd ../AmberCove-lighthouse

# 查看当前所有工作树
git worktree list
```

规则：

- 一个工作树只服务一个任务 / 一个分支，不混用。
- 不同任务不共享未提交文件；公共文件改动必须先汇报确认（见第 3 节）。
- 合并回 `main` 并确认无残留后，清理临时分支与工作树：

```bash
git worktree remove ../AmberCove-lighthouse
git branch -d feat/lighthouse-polish
```

---

## 3. 单文件职责边界

### 3.1 只改本任务对应的资产文件

默认只允许修改本次任务对应的 `js/assets/*.js`：

| 任务范围 | 允许修改的文件 |
| --- | --- |
| 建筑（小屋、船屋、灯塔、风车、鱼市棚、码头、坡道、石阶） | `js/assets/buildings.js` |
| 载具（货卡、帆船、拖船、木艇、冰淇淋车、吊机） | `js/assets/vehicles.js` |
| 角色（海象船长、企鹅店员、水獭码头工、鹈鹕邮差） | `js/assets/characters.js` |
| 道具（街灯、木箱、邮筒、太阳伞、木桶、救生圈、海鸥、云团、环境道具） | `js/assets/props.js` |
| 页面 / 主场景 / 光照 / 管理台逻辑 | `js/main.js`、`js/lab.js`、`index.html`、`lab.html`（需在任务说明中明确授权） |

跨模块任务（如“灯塔 + 夜间光效”）可以修改多个文件，但必须事先在任务说明中写明范围。

### 3.2 共享文件改动必须先汇报确认

以下文件被多个模块与页面共同依赖，**未先汇报并得到确认前不得修改**：

- `js/palette.js`（色板、程序化贴图、共用材质）
- `js/registry.js`（资产目录、id / 元数据）
- `js/helpers.js`（共用几何与建筑部件函数）
- `js/world.js`（主岛世界布局）
- `js/main.js`（主岛装配、后期处理与全局 API）
- `index.html`、`lab.html`（页面骨架与 importmap）
- `AGENTS.md`、`STYLE_SPEC.md`（协作规范本身）

需要改动时，先说明：

1. 要改哪个共享文件、哪几个函数 / 导出；
2. 为什么必须在共享层改，而不是在 `js/assets/*.js` 内完成；
3. 对其他并行任务可能造成的影响与合并顺序。

确认后再改，并在汇报中单独列出共享文件变更，方便合并时优先处理冲突。

### 3.3 不改公开契约

- 不改变 `ASSET_CATALOG` 条目已有字段语义：`{ id, name, category, builder, hasAnimation, defaultFacing, notes }`。
- 不改变 builder 返回结构：`{ group, update?(dt, elapsed), placementOffset?, placementRot?, ... }`。
- 不改变 `index.html` 与 `lab.html` 共用同一份 builder 的约束。
- 不引入 npm 依赖、打包器或外部大型贴图资源；保持零 npm、零打包的纯原生 ES Module。

---

## 4. 精修前先读规范

- 所有模型修改前必须阅读并遵守 `STYLE_SPEC.md`。
- 涉及坐标、朝向、屋顶偏移、材质、光效、验收截图时，以 `STYLE_SPEC.md` 为准。
- 如果 `STYLE_SPEC.md` 与任务要求冲突，先在任务记录中说明冲突点，由任务发起方确认优先级。

---

## 5. 固定验收流程

任务完成前，逐项确认并在汇报中给结果：

1. **规范自查**：对照 `STYLE_SPEC.md` 检查坐标 / 尺寸 / 正面朝向 / 材质与光效约束。
2. **`lab.html` 验收**：
   - 打开 `http://localhost:8000/lab.html`。若未启动本地服务，先在项目根目录运行 `python3 -m http.server 8000`（禁止用 `file://` 直接打开）。
   - 打开浏览器控制台，确认 **无报错**（`console error`、未捕获异常、资源 404 均为 0）。
   - 检查当前物品 `Box3` 尺寸、`min.y`（默认应为 `0.000`；水面 / 空中载具等特殊资产按 `STYLE_SPEC.md` 备注说明）、网格数、三角面。
   - 切换「正 / 背 / 俯 / 斜 45°」四个视角核对，无穿模、无浮空、无尖刺塑料感。
   - 复制 builder 仍可独立构建，单件预览中动画（若 `hasAnimation` 为 `true`）播放 / 暂停正常。
3. **主岛验收**：
   - 打开 `http://localhost:8000/index.html`，确认无控制台报错。
   - 检查本次涉及资产在主岛中的落位、比例、朝向与动画正常，无穿模 / 浮空 / 错位。
   - 若涉及光照、材质、后期处理，用固定机位对比「晴昼 / 夕阳 / 夜景」三档；与改动前一致的部分不应发生意外变化。
4. **提交与汇报**：
   - 提交前 `git diff --stat` 确认仅包含本任务范围内的文件。
   - 汇报内容至少包含：改动清单（文件 + 要点）、验收结果（lab / 主岛 / 三档光照如适用）、遗留问题或未做项、共享文件变更（如有）。
5. **合并与清理**：
   - 汇报并确认后再合并回 `main`（优先使用可读的合并提交或快进合并，保持历史清晰）。
   - 合并后删除已完成分支与临时 worktree，不留临时目录。
   - 合并冲突优先由对应任务窗口解决自己范围内的 `js/assets/*.js`；共享文件冲突需在汇报中单独处理。

---

## 6. 禁止事项速查

- ❌ 直接在 `main` 上改代码或提交。
- ❌ 多窗口共用同一个工作目录。
- ❌ 顺手改动 `js/palette.js`、`js/registry.js`、`js/helpers.js` 等共享文件而不提前确认。
- ❌ 修改其他任务负责的 `js/assets/*.js`。
- ❌ 引入 npm、打包器、外部 2K 大贴图或 PBR 摄影风资源。
- ❌ 未在 `lab.html` 和主岛确认无报错就合并。
- ❌ 把 `console.log`、临时调试代码、测试资源留在仓库里。
