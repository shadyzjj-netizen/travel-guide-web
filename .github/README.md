# Travel Guide Web · 旅行手册

告诉 Codex 想去哪里、去几天、住在哪儿（可选），以及一定想去的地方。先一起敲定每日路线，再把行程做成手机上能点、能缩放地图、能分享的旅行网页。

国内目的地的地点导航和站间路线使用高德地图，国外使用 Google 地图。跨境行程按每一段的目的地切换。

**[下载 Skill 安装包 ZIP](https://github.com/shadyzjj-netizen/travel-guide-web/releases/latest/download/travel-guide-web.zip)** · [查看技能说明](../SKILL.md)

## 怎么用

1. 下载上方的 ZIP，把文件交给 Codex，告诉它：“请检查并安装这个 travel-guide-web 技能。”也可以解压后将整个 `travel-guide-web` 文件夹放到个人技能目录 `~/.codex/skills/`。
2. 开一个新对话，试试下面这句话：

> 用 $travel-guide-web 帮我做一份京都 3 天的旅行手册。酒店还没订，一定想去清水寺和岚山。先给我看每天的路线，确认后再制作网页。

3. 想分享时，再告诉 Codex 是只要静态文件，还是部署到自己的服务器或 GitHub + Vercel。公开前建议把酒店和私人行程替换成公共集合点。

网页模板使用 Node.js 22 构建。照片、行程资料和真实底图需要根据目的地另行准备；网络查证、地图生成与部署需要相应的网络连接或授权。安装包不含个人行程和发布凭据。
