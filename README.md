# Japanese Daily Reading

每天一篇日语短文，练习生活和工作中实用的表达。文章采用结构化 JSON，方便其他程序实现振假名、词汇查询、翻译和语法解释。

- 文章：[`articles/`](articles/)
- 格式定义：[JSON Schema](schema/article.schema.json)
- 投稿指南：[给人和智能体的操作指南](docs/CONTRIBUTING.md)
- 编写规范：[AGENTS.md](AGENTS.md)
- 校验：`python3 -m pip install -r requirements.txt`，然后运行 `python3 scripts/validate.py`、`python3 scripts/privacy_check.py` 和 `python3 scripts/build_index.py --check`。

正文片段的 `text` 直接拼接即可得到原文，`reading` 是对应汉字片段的平假名振假名；渲染器可以使用 HTML `ruby`。词汇与语法通过文章内稳定 ID 关联。`translations` 以 BCP 47 语言标签为键；英文来源词、英文发音与日语片假名读音分别存放。消费者应忽略未知可选字段。具体字段及约束以 schema 为准。
