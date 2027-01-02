[English](README.md) | 简体中文

# skills

插件自带的两个入池技能。Orca 插件不能注册运行时技能，所以正文以文件形式落在这里，
由用户在面板里显式触发「安装入池技能」后复制进 agent 会扫描的技能目录：

- `~/.claude/skills`
- `~/.codex/skills`
- `~/.agents/skills`

只写已经存在的目录：凭空造一个目录不会让任何 agent 认它。

安装不会覆盖内容与插件版本不同的已有技能文件，面板会列出保留了哪些技能目录。想换成插件版本，
在环境检查里点该技能目录的「更新」：面板会先询问确认，只替换 `agents/openai.yaml` 和 `SKILL.md`，
保留目录里的其他文件。想卸载技能，在环境检查里点该技能目录的「移除」：`current` 状态点一次直接移除，
`different` 状态会先询问确认；先删 `SKILL.md` 再删 `agents/openai.yaml`，`agents` 与技能目录只在为空时一并移除。

| 技能            | 作用                                   |
| --------------- | -------------------------------------- |
| `matt-bug`      | 把缺陷报告写成原始工单，只建票不定性   |
| `matt-feature`  | 把需求写成原始工单，只建票不访谈       |

正文由 `src/worker/workflow-skills.ts` 从 `src/protocol/flow.ts` 的流程定义与
`src/protocol/labels.ts` 的标签映射生成。每个技能目录包含 `SKILL.md` 和 `agents/openai.yaml`，保证在 Claude Code、agy 和 Codex 中都只能由用户主动触发。`workflow-skills.test.ts` 会检查仓库里的文件与生成结果一致，改了流程定义要重新生成这两个技能。

建票后，agent 回读工单并核对内容和标签。验收通过只返回链接或本地路径，需手动补图时注明。

技能正文固定用英文：它们是提示词内容，不是界面文案，不跟随面板的 `language` 设置。
