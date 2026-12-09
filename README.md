# 紫晶谕示 · Crystal Oracle

开启摄像头后，张开手掌开始转动牌阵，握拳停住并抽出一张牌。也可以直接用页面上的两个按钮抽牌。每次打开页面会洗好一副 90 张的牌，抽完一副后重新洗牌。

牌库包含 22 张大阿卡那、56 张小阿卡那，以及 12 张原创谕示牌。牌面印有牌名和短句，翻牌后可阅读完整解读。已收集的卡牌保存在当前浏览器中。

## 本地开发

```sh
npm ci
npm run dev
```

默认地址为 http://localhost:5174/mystic-cards/。摄像头在 localhost 或 HTTPS 下使用。首次开启时会下载 [MediaPipe 的手势识别模型](https://github.com/google-ai-edge/mediapipe-samples-web/blob/main/src/tasks/gesture-recognizer.ts)。摄像头画面在浏览器内处理。点击关闭摄像头可停止视频采集。

```sh
npm run lint
npm run build
```
