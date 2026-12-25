# Japanese Daily Reading

每天一篇日语短文，练习生活和工作中实用的表达。文章采用结构化 JSON，方便其他程序实现振假名、词汇查询、翻译和语法解释。

- 文章：[`articles/`](articles/)
- 格式定义：[JSON Schema](schema/article.schema.json)
- 投稿指南：[给人和智能体的操作指南](docs/CONTRIBUTING.md)
- 编写规范：[AGENTS.md](AGENTS.md)
- 校验：`python3 -m pip install -r requirements.txt`，然后运行 `python3 scripts/validate.py`、`python3 scripts/privacy_check.py` 和 `python3 scripts/build_index.py --check`。

正文片段的 `text` 直接拼接即可得到原文，`reading` 是对应汉字片段的平假名振假名；渲染器可以使用 HTML `ruby`。词汇与语法通过文章内稳定 ID 关联。`translations` 以 BCP 47 语言标签为键；英文来源词、英文发音与日语片假名读音分别存放。消费者应忽略未知可选字段。具体字段及约束以 schema 为准。

## 搜索文章

在仓库根目录运行 `python3 -m http.server 8000`，打开 http://localhost:8000/ 。在「記事一覧」输入标题、日文正文、词汇写法、读音或中英文释义的片段。可以同时选择文法、文章级别、分类和收藏。返回列表时保留条件。

新增或修改文章后运行 `python3 scripts/build_index.py`，一起提交路径清单 `articles/index.json` 和搜索索引 `articles/search/index.json` 的更新。`--check` 会检查两者。列表只加载搜索索引，打开文章时才读取完整内容。

## 导出到 Anki

在仓库根目录运行（仅需 Python 标准库）：

```sh
python3 scripts/export_anki.py > vocabulary.tsv
python3 scripts/export_anki.py --since 2026-12-20 --include-grammar > recent.tsv
```

默认导出全部文章的词汇。`--since YYYY-MM-DD` 按文章日期筛选，包含当天。`--include-grammar` 额外导出文法，每个句型一行，背面包含中英文解释和全部例句。

在 Anki 中导入 UTF-8 文件，选择制表符分隔、基本卡片类型，关闭 HTML。文件无表头，第一列映射到正面（词汇和读音或句型），第二列映射到背面（中英文释义和日文例句）。不同文章中的相同词条分别导出，如需全部保留，请在导入时允许重复。

词汇优先使用第一条例句，其次查找关联词汇 ID 的正文句子、包含原词的正文或概要，最后尝试按词干匹配活用形式。词干匹配可能有误，建议导入前核对。找不到例句时仅导出释义。

运行 `python3 scripts/test_study.py` 检查搜索字段、例句选择、TSV 格式和日期筛选。
