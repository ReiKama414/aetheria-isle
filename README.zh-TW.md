# Aetheria Isle

[English](./README.md) · **繁體中文**

> **A world beyond the waves** — 可在本機執行的程序化 3D 海島垂直切片：地形、建築、室內、角色、海洋與音訊皆由程式建立，不以圖片、影片或全景冒充即時 3D

<p align="center">
  <img src="./artifacts/aetheria-isle-preview.jpg" alt="Aetheria Isle — 別墅前庭、海洋與棕櫚，黃昏光線" width="920" />
</p>

<p align="center">
  <a href="https://github.com/ReiKama414/aetheria-isle">Star</a>
  ·
  <a href="https://reikama414.vercel.app/">個人網站</a>
  ·
  <a href="#快速開始">快速開始</a>
  ·
  <a href="#license--權限">授權</a>
</p>

---

## 為什麼做

在瀏覽器裡走一座私人海島：別墅、海岸、泳池、碼頭與山脊步道，可切換第一人稱、第三人稱或自由環繞，並搭配 Gerstner 海面與時段光照

## 亮點

- **程序化世界** — 高度場海岸、可行走的主別墅室內、客房、涼亭、無邊際泳池、碼頭與山頂觀景
- **分層海洋** — 六層 Gerstner 波、依水深著色與泡沫、可選平面反射、水下霧化與音訊濾波
- **三種鏡頭** — 第一人稱（Pointer Lock，另有拖曳後備）、第三人稱跟隨、首頁環繞與自由探索
- **時段與畫質** — Morning、Golden hour、Moonlight；Low / Medium / Ultra 會重建海洋密度、陰影、反射與自適應 DPR
- **回歸測試** — 十五項 Node 測試涵蓋碰撞、門、樓梯、海灘連通與反射狀態

## 技術棧

| 範圍 | 選用 |
| --- | --- |
| 應用 | Vite 7 · React 19 · TypeScript |
| 場景 | three.js · 自寫 GLSL（海洋、焦散、天空） |
| 狀態 | Zustand |
| 物理 | 高度場 · AABB · 坡道 · 固定子步進 |
| 聲音 | Web Audio 合成（浪、風、鳥鳴、腳步） |
| 字型 | Cormorant Garamond · DM Sans（`public/fonts/` 內建） |

## 快速開始

需要 Node.js 22.12 或以上，以及支援 WebGL 2 的桌面瀏覽器

```bash
npm install
npm run dev
```

開啟[本機開發伺服器](http://127.0.0.1:5187/)（連接埠 **5187**，`vite.config.ts` 設有 `strictPort`；若已被佔用請在該檔調整，勿隨意終止其他程式）

```bash
npm test
npm run build
npm run preview
```

正式輸出位於 `dist/`，交由任何靜態 HTTP 伺服器提供，不要以 `file://` 開啟。無環境變數；專案不自行部署、不登入外部服務、不上傳資料

## 操作

| 動作 | 方式 |
| --- | --- |
| 進入島嶼 | 前庭 **Enter Island** · **Explore** 為自由環繞 |
| 移動 | WASD / 方向鍵 · **Shift** 跑步 · **Space** 跳躍 |
| 視角 | 點擊世界以 Pointer Lock · **Esc** 釋放 · 瀏覽器拒絕時可拖曳觀看 |
| 互動 | **F** 開關門、坐休息椅 · 門也可直接點擊 |
| 游泳 | 深水中 **C** 下潛 · 放開浮回水面 |
| 介面 | **H** 隱藏／顯示 · **R** 或右下角「返回庭院」回到安全落點 |
| 鏡頭 | 左下角：第一人稱 / 第三人稱 / 自由環繞 · 角色位置保留 |
| 環繞 | 左鍵旋轉 · 滾輪縮放 · 右鍵平移 |
| 截圖 | 相機圖示下載 WebGL 畫面 PNG · 最佳視角回到島嶼全景 |
| 時段與設定 | 右上角時段 · 音量、靜音、畫質與即時統計 |

音訊須在使用者互動後才建立 AudioContext。首頁預設靜音，Enter / Explore 會啟動環境音

### 一條連續的室內路線

前庭 → 中央拱廊 → 木門（**F**）→ 主通道 → 東側樓梯（24 階）→ 上層平台 → 東側走廊 → 前方陽台。此路線不傳送人物

一樓：客廳、廚房、中島、餐桌、浴室。二樓：兩間臥室、浴室、走廊、海景陽台。南邊石板步道至沙灘與碼頭；西邊至客房與涼亭；西北山脊至最高觀景點

## 場景與海洋

- 約 350–380 公尺寬、不規則海岸的高度場 Mesh：沙灘、海灣、岩岸、西北峭壁、丘陵與海床
- 六層 Gerstner 頂點位移與程序化 Fourier 法線細節；遠處 LOD 與過濾以減少閃爍
- 512² 浮點海床高度來自同一份可行走地形；泡沫由水深、波高、時間與噪聲驅動
- Fresnel、陽光高光、天空反射；Medium / Ultra 加入有裁切平面的離屏平面反射
- 淺水可見海床幾何、稀疏珊瑚與海草、實例化魚群；海床與泳池底有動畫焦散近似
- 泳池獨立水面、較小波幅、專用反射高度、實際池底與階梯
- 棕櫚、橄欖、柏樹、花叢、岩石；葉片風動、雲層、飛鳥、月亮與星空
- 即時日照與陰影；夜間室內、露台與泳池燈光

## 畫質與效能

| 模式 | 海洋分段 | DPR 上限（約） | 陰影 | 反射 |
| --- | --- | --- | --- | --- |
| Low | 160 × 160 | 0.85 | 關 | 解析天空 |
| Medium | 260 × 260 | 1.35 | 2048² 日照 | 512² 平面（靜止時降頻） |
| Ultra | 380 × 380 | 2 | 4096² 日照 | 1024² 平面（靜止時降頻） |

連續低於約 28 FPS 時 DPR 逐步降低，高於約 55 FPS 時逐步恢復。設定面板顯示 FPS、draw calls、triangles、DPR 與主執行緒 CPU 時間；GPU 計時標示為 unavailable。**1080p 30/60 FPS 與 RTX 5060 Ti 1440p 60 FPS 為目標，尚未在該硬體完成驗證**

## 驗證

詳細驗收與剩餘限制見 [VERIFICATION.md](./VERIFICATION.md)

```bash
npm test   # 15 項 — 海岸、門、樓梯、碰撞推出、反射狀態、第三人稱攝影機
```

## 專案結構

```text
src/
  app/                 React 介面、WorldEngine、樣式
  stores/              Zustand 體驗狀態
  camera/              三種攝影機、輸入、鏡頭碰撞
  characters/          分節人物與程序化動作
  physics/             高度場、AABB、地板、坡道與防穿透子步進
  world/
    terrain/           地形、海床資料、焦散
    ocean/             Gerstner GLSL、泳池、平面反射
    buildings/         建築、室內、家具、門、碼頭、步道
    vegetation/        植物、岩石、水下生態與飛鳥
    environment/       天空、時間、光源、雲層、月亮與星空
  audio/               Web Audio 環境音、腳步與鳥鳴
  utils/               材質與靜態幾何批次工具
tests/                 連通性、碰撞、攝影機回歸測試
public/fonts/          本地字型與 SIL OFL 授權
public/models/         選用 GLB（例如 explorer）
```

開發模式在 `window.__aetheria` 暴露引擎供本機除錯；正式 build 不提供

## 第三方出處

本倉庫的程式、Shader 與文案適用下方[授權](#license--權限)。依賴套件維持各自條款：

| 套件／素材 | 角色 |
| --- | --- |
| React · React DOM · Vite · Zustand · lucide-react | 應用外殼與介面 |
| three.js | WebGL 與範例（OrbitControls、Sky、Reflector 等） |
| TypeScript · tsx | 型別檢查與 Node 測試 |
| [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) · [DM Sans](https://fonts.google.com/specimen/DM+Sans) | 介面字型，SIL Open Font License 1.1，檔案在 `public/fonts/` |

幾何、材質與音訊除非另有說明皆在專案內生成；執行時沒有缺失的外部模型或音訊 URL。音訊為即時合成，並非實地錄音

## 連結

| | |
| --- | --- |
| 倉庫 | [aetheria-isle](https://github.com/ReiKama414/aetheria-isle) |
| 作者 | [ReiKama414](https://github.com/ReiKama414) |
| 個人網站 | [作品集](https://reikama414.vercel.app/) |
| 授權全文 | [LICENSE](./LICENSE) |

## License / 權限

以 [MIT License](./LICENSE) 釋出。Copyright (c) 2026 ReiKama414。

- [GitHub](https://github.com/ReiKama414/aetheria-isle)
- [個人網站](https://reikama414.vercel.app/)
- [授權全文](./LICENSE)

---

<sub>程序化海島探索 · ReiKama414 · 2026</sub>
