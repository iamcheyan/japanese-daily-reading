# 振假名生成与人工复核流程

## 工具来源

文章的读音候选由 [Kuromoji.js](https://github.com/takuyaa/kuromoji.js) 生成；依赖固定为 `kuromoji@0.1.2`，使用 npm lockfile 锁定版本。它与 Fudoki 使用的分词读音引擎相同，并沿用 Fudoki 的年份、数字和月份读法规则。数字相关项目仍会标记要求人工核对，因为数字与助数词读法取决于语境。`jmdict-simplified` / JMdict 是词义词典，不是逐句振假名生成器，因此不拿词义词典代替分词读音工具。

生成器还为语境异读词（如「明後日」「角」「縁」）发出复核标记，并覆盖常用词「宝物」的词典异读；这些提示仍须按句意核对，不能当作普遍读法规则。Kuromoji.js 代码按 Apache-2.0 许可发布，并包含 mecab-ipadic 2.7.0-20070801 词典数据。词典数据的 NAIST / ICOT 署名、免责声明和再分发条件见依赖包内 `node_modules/kuromoji/NOTICE.md`；不要把词典数据单独复制或重新发布而遗漏该通知。文章仓库只锁定开发依赖，不把运行词典打进网站资源。

## 每篇新文章或任何文章读音修改

1. **先写日文原文。** 标题、每个正文句子、词汇表达与例句、语法例句都先写成无振假名的日文。不要让生成器改写原文。
2. **逐段生成候选片段。** 在仓库根目录运行 `npm ci`（首次安装或 lockfile 更新后），再把一段日文通过标准输入交给生成器：

   ```sh
   node scripts/generate_furigana.mjs < /path/to/japanese-draft.txt > /path/to/furigana-candidate.json
   ```

   `segments` 是可复制到文章 JSON 的候选片段；`token_review` 逐词列出分词边界、词典读音和片段；`review_flags` 列出专名、数字或其他需要特别核对的项目。生成器不改写输入，也不直接修改文章文件。正文、标题、词汇及语法例句要分别生成和核对，不能只处理正文。已有 JSON 可用 `node scripts/regenerate_article_furigana.mjs articles/<article>.json > /path/to/candidate.json` 一次生成所有结构化片段的候选；它保留原文和词汇关联，但会移除旧复核记录。标准输出是候选 JSON；标准错误还会列出词汇表达字段的保存读音与工具建议读音，因为该字段不是 `segments` 结构，必须人工核对后手动更新。候选文件仍须完整人工复核后再替换正式 JSON。
3. **逐词人工核实。** 候选不是正确性证明。对照上下文核对每个汉字词的读音、词界和振假名覆盖范围；确认送り仮名、助词、活用、数字与助数词、日期、姓名地名及同形异读词。专名和数字读法必须查可靠词典或有出处的资料；没有可靠依据时改写或避用，不猜读音。将阅读标注尽量贴在对应汉字上，假名、助词、标点不带重复振假名。发现工具候选错误时，手动改正并复查整句。
4. **记录完整复核。** 文章 `metadata.furigana_review` 必须记录工具版本、复核日期、人工确认和五项检查完成情况。它是人工复核声明，不代表模型或脚本替作者背书。
5. **不合格就停。** 任一读音、词界、上下文或专名/数字仍有疑问，不能填写完整复核记录，也不能提交。不要为了让校验通过而随意填读音或勾选复核项。
6. **生成后再整篇检查。** 检查日文原文拼接是否逐字不变；从头重读标题、正文、词汇和语法例句，专门找读音错配、假名重复、读音范围过宽、遗漏汉字、翻译与日文不一致。再运行格式、隐私和索引检查，逐项审阅 `git diff`。任何一项不通过都禁止提交或推送。

## 复核记录格式

```json
"metadata": {
  "furigana_review": {
    "tool": "kuromoji@0.1.2",
    "human_reviewed": true,
    "reviewed_at": "YYYY-MM-DD",
    "checks": [
      "readings",
      "word-boundaries",
      "okurigana-and-particles",
      "names-and-numbers",
      "context-and-inflection"
    ]
  }
}
```

CI 会对本次变更的文章检查这份记录；缺项或复核声明不完整会失败。这个门槛能确认流程确实执行并留下责任记录，但不能证明日语本身正确，最终质量仍以逐项人工复核为准。

## 本地检查

```sh
npm ci
node scripts/generate_furigana.mjs < /path/to/japanese-draft.txt
python3 scripts/validate.py
python3 scripts/privacy_check.py
python3 scripts/build_index.py --check
python3 scripts/check_furigana_review.py articles/<changed-article>.json
```

文章第一次加入索引前还要运行 `python3 scripts/build_index.py`。所有自动检查通过且人工复核完成后，才可以提交。
