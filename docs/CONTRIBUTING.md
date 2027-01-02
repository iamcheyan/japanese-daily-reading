# 贡献文章：给人和智能体的操作指南

本仓库所有内容公开。任何智能体或外部工具都可以按本规范准备投稿；写入 GitHub 需要对应的仓库权限，仓库公开不等于所有人有推送权限。没有权限时，可以 fork 后提交 Pull Request。

## 发布流程

1. 阅读根目录 [AGENTS.md](../AGENTS.md) 和 [JSON Schema](../schema/article.schema.json)，参考 `articles/coffee-after-work.json`。只提取适合公开的日语表达，重新创作虚构、自然的小故事，不转存原始对话。不得上传凭据、API key、银行卡号、姓名、住址、电话号码、邮箱、账户、公司内部信息、私人聊天或其他可识别信息；不确定就省略。切勿把密钥当示例，即便经过部分遮盖也不要上传。
2. 在 `articles/` 新建一个语义化英文短文件名，如 `quiet-morning.json`；`id` 必须与文件名一致。`date` 为 Tokyo 当天日期（`YYYY-MM-DD`），它与文件名独立。同一天允许多篇，禁止覆盖已有文章。`category` 从 `diary` 日记、`science` 科普、`fiction` 小说、`story` 故事、`essay` 散文、`fairy-tale` 童话、`conversation` 对话中选择；轮换题材。用户要求 N3～N2 程度、每篇日文正文约 300～400 个字符，内容自然成熟，轮换题材。
3. 提供日语文章概要（`summary.ja`）、中英文翻译、词汇、重要语法。正文、标题、词汇表达与例句、语法例句中的振假名，必须先用 `docs/FURIGANA_WORKFLOW.md` 中锁定的 Kuromoji 工具生成候选，再逐项人工核对读音、词界、送り仮名、助词、活用、数字/助数词、专名和上下文。生成结果不是正确性证明；没有可靠依据就改写或避用，不猜读音。检查原文拼接未变，并填写完整的 `metadata.furigana_review`。不合格或仍有疑问的文章禁止提交。外来语写明意义、来源与读音，无法确认的来源写 unknown。详见 schema 的字段定义。不要发明例句来源或词源。
4. 运行 `python3 scripts/build_index.py` 更新网站索引。安装校验依赖 `python3 -m pip install -r requirements.txt` 和读音工具依赖 `npm ci`，然后运行 `python3 scripts/validate.py`、`python3 scripts/privacy_check.py`、`python3 scripts/build_index.py --check` 及 `python3 scripts/check_furigana_review.py articles/<changed-article>.json`。人工审阅所有待公开文件和 Git diff，确认日语内容及读音合格、没有个人信息、凭据或不当内容。自动规则不可能证明语言内容正确或发现所有秘密。任一人工/自动检查失败都禁止提交或推送，先修正再完整复查。
5. 提交 JSON 和更新后的索引，通过正常 Git 工作流推送或提交 PR。CI 会检查格式与隐私风险；仓库启用 Pages 时发布最新通过的主分支。不要推送原始对话、附件、个人资料、认证文件或 `.env`。外部工具应在可信环境执行同样的检查。

## 更新与兼容性

保留既有文章的 `id`，客户端收藏以此关联。向后兼容地增加可选字段，并更新 schema 和文档；不兼容变化须升级 `schema_version` 主版本并提供迁移。消费者应忽略未知可选字段。网站和文章均直接保存在同一仓库；只编辑文章而不更新索引会造成文章无法显示。

## 本地推送保护

运行 `git config core.hooksPath .githooks` 启用本仓库自带的 pre-push 检查。它会检查当前工作树，但无法代替服务端 CI 或人工审查，也不能阻止使用其他客户端绕过。GitHub Actions 对推送和 PR 再次检查；仓库管理员可在 GitHub 分支保护中要求检查通过后才能合并。
