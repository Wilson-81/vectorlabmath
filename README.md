# AA HL Vector Lab · 向量实验室

用可旋转的三维图理解 IB Mathematics AA HL 向量几何。改变点或直线的参数，图形、公式和计算结果也会实时更新。

[打开网站](https://aa-hl-vector-lab.etherealsnow8.chatgpt.site/) · [进入综合难题区](https://aa-hl-vector-lab.etherealsnow8.chatgpt.site/practice.html?view=challenge)

## 这个项目从哪里开始

学异面直线时，我能用公式算出距离，却很难在纸上看出哪一段才是最短的。于是我把公式里的点、向量和最短线段放到同一张可以旋转的图上。例如，点击公式里的距离 $d$，可以高亮图中连接两个垂足的线段 $HK$。

## 可以体验什么

- **几何实验**涵盖异面直线距离、点线距离、向量投影、直线与平面夹角和共同垂线。可以直接打开网站试玩。
- **综合难题区**有 23 道短题和 23 道四问长题。可以按章节和题型选题，交卷后逐问查看得分和解析。
- **练习记录**包括成绩、用时和错题本。练习与个人记录使用 ChatGPT 登录。

## English overview

AA HL Vector Lab is an interactive study tool for IB Mathematics. Change the inputs in a rotatable 3D scene and watch the geometry, formulas, and calculations update together. The challenge bank includes short problems and four-part investigations.

## 功能演示

| 功能 | 可以试什么 |
| --- | --- |
| 3D 几何 | 拖动旋转或滚轮缩放，修改点和方向向量，点击公式中的符号在图中高亮 |
| 向量专项练习 | 按考点选题，也可以用综合换题和自适应练习 |
| AA HL 综合难题 | 按章节和长短筛选，或抽一道。长题可跳转小问，日常模式有单独提示 |
| 计时和评分 | 日常练习可暂停，模拟考试连续计时。交卷可查看各小问的得分和解析 |
| 我的学习 | 查看历史成绩，重做错题，按时复测 |

## 在电脑上运行

用 Node.js 24，从仓库目录运行下面的命令，再打开 `http://127.0.0.1:4173/`。

```sh
npm run dev
```

本地预览自动使用测试账号和内存数据库。可以作答、交卷和查看错题，重启后清空本地记录。线上练习使用各自的 ChatGPT 账号。

```sh
npm run build
node --test
```

界面和 3D 绘图在 `public/`，题库、评分流程和练习接口在 `worker/`，数据库表定义在 `drizzle/`。

## AI 辅助

项目从实际学习中遇到的问题出发。功能选择、图形标注和讲解顺序经过多轮试用调整，代码开发和部署使用了 AI 辅助。

