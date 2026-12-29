# T34 删除旧代码

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

开始前确认两件事，缺一件就停下来问项目所有者：

1. T02 至 T33 都已完成并提交，或者项目所有者明确说某些不做。
2. 项目所有者同意删除 `legacy/`。

```bash
git rm -r -q legacy docs/upgrade/drafts
npm run check
```

旧代码仍然可以从 `legacy` 标签里找回。删除文件不会缩小 git 历史，也不会清除历史里的密钥。要清除历史需要改写并强制推送，由项目所有者决定，不要自己做。

## 完成标准

- `npm run check` 退出码为 0。
- `grep -rn "legacy" src scripts` 没有输出。

## 检查和交付

1. `npm run check` 必须退出码为 0。
2. 提交：`git commit -am "chore(T34): 删除旧代码"`。
3. 回复我：删除了什么，检查结果是什么。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
