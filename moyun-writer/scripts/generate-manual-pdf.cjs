'use strict';

var puppeteer = require('puppeteer');
var fs = require('fs');
var path = require('path');

var outDir = path.join(__dirname, '..', 'distributable');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
var outFile = path.join(outDir, '墨韵写作助手_使用说明.pdf');

var html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@400;600&display=swap');

  @page {
    size: A4;
    margin: 0;
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'Noto Sans SC', sans-serif;
    background: #1A1209;
    color: #FAF3E0;
    font-size: 9.5pt;
    line-height: 1.75;
    widows: 2;
    orphans: 2;
    padding: 0;
  }

  .cover-page {
    page-break-after: always;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    text-align: center;
    background: #1A1209;
    padding: 6mm;
  }

  .cover-page h1 {
    font-family: 'Noto Serif SC', serif;
    font-size: 32pt;
    color: #C8963E;
    letter-spacing: 6px;
    margin-bottom: 10px;
  }

  .cover-page .subtitle {
    font-size: 13pt;
    color: #E0C88E;
    margin-bottom: 28px;
  }

  .cover-page .divider {
    width: 100px;
    height: 1.5px;
    background: #C8963E;
    margin: 18px auto;
  }

  .cover-page .meta {
    font-size: 9.5pt;
    color: #8BA7BC;
    margin-top: 18px;
  }

  .cover-page .footer-note {
    margin-top: 80px;
    font-size: 7.5pt;
    color: #5B7B94;
  }

  .section {
    page-break-before: always;
    padding: 6mm 6mm 6mm 6mm;
  }

  .section:first-of-type {
    page-break-before: auto;
  }

  h1 {
    font-family: 'Noto Serif SC', serif;
    font-size: 16pt;
    color: #C8963E;
    margin-top: 4px;
    margin-bottom: 8px;
    padding-bottom: 5px;
    border-bottom: 1.5px solid #C8963E;
    page-break-after: avoid;
  }

  h2 {
    font-family: 'Noto Sans SC', sans-serif;
    font-size: 11pt;
    color: #C8963E;
    margin-top: 14px;
    margin-bottom: 5px;
    padding-bottom: 2px;
    border-bottom: 0.6px solid rgba(200,150,62,0.35);
    page-break-after: avoid;
  }

  h3 {
    font-family: 'Noto Sans SC', sans-serif;
    font-size: 10pt;
    color: #E0C88E;
    margin-top: 10px;
    margin-bottom: 3px;
    page-break-after: avoid;
  }

  p { margin-bottom: 5px; text-align: justify; }
  br { display: block; margin: 2px 0; }

  ul {
    margin: 3px 0 6px 16px;
    list-style: none;
  }
  ul li {
    position: relative;
    padding-left: 10px;
    margin-bottom: 2px;
    font-size: 9pt;
    page-break-inside: avoid;
  }
  ul li::before {
    content: '\\2022';
    position: absolute;
    left: 0;
    color: #C8963E;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0;
    font-size: 8pt;
    page-break-inside: avoid;
  }
  th {
    background: #3D2B1F;
    color: #E0C88E;
    padding: 5px 7px;
    text-align: left;
    font-weight: 700;
    border-bottom: 1px solid #C8963E;
  }
  td {
    padding: 4px 7px;
    border-bottom: 1px solid rgba(200,150,62,0.12);
  }

  .step-group {
    page-break-inside: avoid;
    margin: 4px 0;
  }
  .step {
    margin: 3px 0;
    padding: 2px 0;
  }
  .step-label {
    color: #C8963E;
    font-weight: 700;
  }

  .note-box {
    background: #3D2B1F;
    border-left: 3px solid #F59E0B;
    padding: 6px 10px;
    margin: 6px 0;
    font-size: 8pt;
    page-break-inside: avoid;
  }

  .tip-box {
    background: #1a3a1a;
    border-left: 3px solid #34D399;
    padding: 6px 10px;
    margin: 6px 0;
    font-size: 8pt;
    page-break-inside: avoid;
  }

  .code-block {
    background: #2A1E14;
    padding: 5px 10px;
    margin: 3px 0 6px 0;
    font-size: 7.5pt;
    color: #E0C88E;
    border-radius: 2px;
    line-height: 1.5;
    page-break-inside: avoid;
  }

  .flow-step {
    page-break-inside: avoid;
    margin-top: 5px;
    padding: 5px 10px;
    background: rgba(200,150,62,0.06);
    border-left: 2px solid #C8963E;
  }
  .flow-step .label {
    color: #C8963E;
    font-weight: 700;
    font-size: 8.5pt;
  }
  .flow-step p { margin-bottom: 2px; }
  .flow-step ul { margin-bottom: 0; }

  .doc-footer {
    margin-top: 18px;
    padding-top: 8px;
    border-top: 0.5px solid rgba(200,150,62,0.2);
    text-align: center;
  }
  .doc-footer p {
    text-align: center;
    color: #5B7B94;
    font-size: 7.5pt;
    margin-bottom: 2px;
  }

  .compact-top { margin-top: 0; }
</style>
</head>
<body>

<!-- ==================== 封面 ==================== -->
<div class="cover-page">
  <h1>墨韵写作助手</h1>
  <div class="subtitle">AI 驱动的小说创作工具</div>
  <div class="divider"></div>
  <div class="meta">基于 DeepSeek API 的使用指南</div>
  <div class="meta" style="font-size:8.5pt">v1.0.0</div>
  <div class="footer-note">本说明文档由 DeepSeek 模型驱动生成</div>
</div>

<!-- ==================== 目录 ==================== -->
<div class="section">
<h1>目录</h1>
<div style="column-count:2; column-gap:20px; margin-top:6px;">
<div class="step"><span class="step-label">一</span>　软件概述</div>
<div class="step"><span class="step-label">二</span>　快速开始</div>
<div class="step"><span class="step-label">三</span>　配置 DeepSeek API</div>
<div class="step"><span class="step-label">四</span>　界面导览</div>
<div class="step"><span class="step-label">五</span>　项目管理</div>
<div class="step"><span class="step-label">六</span>　设定完善</div>
<div class="step"><span class="step-label">七</span>　大纲生成</div>
<div class="step"><span class="step-label">八</span>　章节写作</div>
<div class="step"><span class="step-label">九</span>　自动创作</div>
<div class="step"><span class="step-label">十</span>　性能监控</div>
<div class="step"><span class="step-label">十一</span>　导出正文</div>
<div class="step"><span class="step-label">十二</span>　上下文管理</div>
<div class="step"><span class="step-label">十三</span>　设置详解</div>
<div class="step"><span class="step-label">十四</span>　故障排除</div>
</div>
</div>

<!-- ==================== 一、软件概述 + 二、快速开始 ==================== -->
<div class="section">
<h1>一、软件概述</h1>
<p>墨韵写作助手是一款面向小说创作者的 AI 辅助写作工具，深度集成 DeepSeek 等主流大语言模型 API，提供从世界观设定、角色构建、章节大纲到正文写作的全流程智能辅助。</p>

<h2>核心特色</h2>
<ul>
  <li>深度集成本地与云端 AI：支持 LM Studio、DeepSeek、OpenAI、通义千问、Ollama 等主流平台</li>
  <li>双模式创作：手动模式（设定→大纲→写作）与自动模式（一键生成全本）</li>
  <li>AI 审查润色：生成内容后自动检查逻辑漏洞、无铺垫描述等叙事问题</li>
  <li>章节导出：按项目分文件夹，每章独立 TXT 文件</li>
  <li>上下文监控：实时跟踪 Token 消耗，超限自动警告</li>
</ul>

<h1>二、快速开始</h1>

<h2>2.1 环境要求</h2>
<ul>
  <li>操作系统：Windows 10/11，macOS 12+，Linux（需桌面环境）</li>
  <li>内存：推荐 8GB 以上；磁盘：推荐 500MB 可用空间</li>
  <li>网络：访问 DeepSeek API 需要互联网连接</li>
</ul>

<h2>2.2 安装与启动</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>解压压缩包到任意目录。</div>
  <div class="step"><span class="step-label">步骤 2：</span>双击运行「墨韵写作助手.exe」。</div>
  <div class="step"><span class="step-label">步骤 3：</span>应用自动启动内置 Web 服务器（端口 9527）并打开主界面。</div>
  <div class="step"><span class="step-label">步骤 4：</span>首次使用请进入「设置」页面配置 DeepSeek API。</div>
</div>

<div class="tip-box">✓ 如遇端口占用，应用会自动切换到 9528。</div>

<h2>2.3 首次使用流程</h2>
<p>推荐的首次使用工作流：配置 API → 创建项目 → 完善设定 → 生成大纲 → 撰写第一章 → AI 审查润色 → 导出正文。</p>
</div>

<!-- ==================== 三、配置 DeepSeek API ==================== -->
<div class="section">
<h1>三、配置 DeepSeek API</h1>
<p>墨韵写作助手支持多种 AI 平台。以下以 DeepSeek 为例说明配置步骤。</p>

<h2>3.1 进入设置</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>点击顶部栏右侧的「齿轮」图标进入设置页面。</div>
  <div class="step"><span class="step-label">步骤 2：</span>在「AI 平台」区域，从下拉菜单选择「DeepSeek — DeepSeek 官方 API」。</div>
</div>
<p>选择后系统会自动填入 API 地址（https://api.deepseek.com）和模型名称（deepseek-chat）。</p>

<h2>3.2 填写 API Key</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>在「API Key」输入框中粘贴您的 DeepSeek API Key。</div>
  <div class="step"><span class="step-label">步骤 2：</span>点击「测试连接」验证配置是否正确。</div>
  <div class="step"><span class="step-label">步骤 3：</span>如果连接成功，状态将显示为「连接正常」。</div>
</div>
<div class="tip-box">✓ DeepSeek API Key 可在 platform.deepseek.com 获取。输入框以密码形式显示，保护您的密钥安全。</div>

<h2>3.3 选择/输入模型</h2>
<p>DeepSeek 默认模型为 deepseek-chat。如需使用其他模型（如 deepseek-reasoner），可在「模型名称」输入框中手动填写。对于支持模型列表自动获取的平台（如 LM Studio、OpenAI、Ollama），系统会显示「刷新模型列表」按钮，点击即可从服务器拉取可用模型。</p>

<h2>3.4 平台配置隔离</h2>
<p>墨韵写作助手支持为每个平台独立保存配置。当您切换到不同平台时，系统会自动保存当前平台的 API 地址、API Key 和模型名称，并恢复目标平台之前保存的配置，然后清空连接状态，提示重新测试。</p>
<div class="note-box">ⓘ 您只需在每个平台配置一次，切换后无需重复输入。</div>

<h2>3.5 支持的 AI 平台一览</h2>
<table>
<tr><th>平台</th><th>默认模型</th><th>认证</th><th>模型获取</th></tr>
<tr><td>DeepSeek</td><td>deepseek-chat</td><td>API Key</td><td>手动输入</td></tr>
<tr><td>OpenAI</td><td>gpt-4o-mini</td><td>API Key</td><td>/v1/models</td></tr>
<tr><td>LM Studio</td><td>本地选择</td><td>可选</td><td>/v1/models</td></tr>
<tr><td>通义千问</td><td>qwen-plus</td><td>DASHSCOPE Key</td><td>/v1 + 备用列表</td></tr>
<tr><td>Ollama</td><td>llama3</td><td>可选</td><td>/v1/models</td></tr>
</table>
</div>

<!-- ==================== 四、界面导览 + 五、项目管理 ==================== -->
<div class="section">
<h1>四、界面导览</h1>
<p>主界面由以下核心区域组成。</p>

<h2>4.1 顶部栏</h2>
<p>位于窗口最顶部，从左到右依次显示：软件图标与名称、当前项目名称、AI 连接状态指示器（绿点=已连接，显示当前平台名称）、导出按钮、版本历史按钮、设置按钮。</p>

<h2>4.2 项目侧边栏</h2>
<p>左侧宽度为 208px 的面板，显示所有项目列表。每个项目以首字母图标+项目名称显示，选中项目高亮并展示上下文消耗进度条。悬停显示删除按钮，底部「+ 新建项目」按钮创建新项目。</p>

<h2>4.3 内容区域</h2>
<p>中间分为三个纵向区域：</p>
<ul>
  <li>左侧 260px：大纲面板（上）+ 素材面板（下）</li>
  <li>中间：正文写作区（章节标题 + 正文编辑/预览）</li>
  <li>右侧：AI 辅助面板（模式切换 + 指令输入 + 生成输出）</li>
</ul>

<h2>4.4 状态栏</h2>
<p>窗口最底部的固定条，显示 AI 连接状态、保存状态、自动保存倒计时、当前章节字数统计。</p>

<h1>五、项目管理</h1>

<h2>5.1 创建项目</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>点击项目侧边栏底部的「+ 新建项目」按钮。</div>
  <div class="step"><span class="step-label">步骤 2：</span>输入项目名称，按 Enter 确认。</div>
  <div class="step"><span class="step-label">步骤 3：</span>项目创建后自动设为当前活动项目。</div>
</div>

<h2>5.2 切换与删除</h2>
<p>点击侧边栏中的项目按钮即可切换，系统会自动中止正在进行的 AI 生成任务。悬停项目名称点击 × 按钮删除，或右键快速删除。</p>
<div class="note-box">ⓘ 删除项目不可撤销，请谨慎操作。</div>
</div>

<!-- ==================== 六、设定完善 ==================== -->
<div class="section">
<h1>六、设定完善（Refine 模式）</h1>
<p>「设定完善」是推荐的创作起点，位于 AI 面板第一个标签页，用于构建世界观、人物角色和创作笔记。</p>

<h2>6.1 创建设定素材</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>在 AI 面板顶部标签页选择「设定完善」。</div>
  <div class="step"><span class="step-label">步骤 2：</span>在素材面板中手动创建「世界观设定」和「人物设定」条目，或使用 AI 生成。</div>
  <div class="step"><span class="step-label">步骤 3：</span>在指令输入框中输入要求，点击「生成」。</div>
  <div class="step"><span class="step-label">步骤 4：</span>生成内容可通过「插入」按钮导入或复制到剪贴板后粘贴到素材面板。</div>
</div>

<h2>6.2 快捷提示词</h2>
<ul>
  <li><b>检查设定一致性</b> — 自动识别设定中的矛盾或缺失</li>
  <li><b>丰富世界观</b> — 补充地理、历史、文化等细节</li>
  <li><b>深化人物</b> — 完善角色背景故事和行为动机</li>
  <li><b>完善伏笔设计</b> — 设计贯穿全书的伏笔和暗线</li>
</ul>

<h2>6.3 素材面板说明</h2>
<p>素材面板位于左侧大纲面板下方，分三种类型：</p>
<ul>
  <li><b>世界观</b>（worldview）：时代背景、地理环境、势力分布等全局设定</li>
  <li><b>人物</b>（character）：角色名、身份、性格、核心动机</li>
  <li><b>笔记</b>（note）：创作笔记、章节大纲等自由文本</li>
</ul>
<div class="note-box">ⓘ 设定素材会被 AI 自动读取，完善的设定能显著提升生成质量。</div>
</div>

<!-- ==================== 七、大纲生成 ==================== -->
<div class="section">
<h1>七、大纲生成（Outline 模式）</h1>

<h2>7.1 生成大纲</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>切换到「大纲生成」标签页，AI 自动读取已有设定作为上下文。</div>
  <div class="step"><span class="step-label">步骤 2：</span>点击「生成大纲」按钮或使用快捷提示词。</div>
  <div class="step"><span class="step-label">步骤 3：</span>生成完成后，点击「解析大纲并创建章节」转换为章节列表。</div>
</div>

<h2>7.2 快捷提示词</h2>
<ul>
  <li><b>完整大纲</b> — 包含章节标题和 3-5 句话概述的详细大纲</li>
  <li><b>简要大纲</b> — 每章仅一行标题的简洁大纲</li>
  <li><b>扩展现有大纲</b> — 基于已有大纲补充细节和伏笔</li>
</ul>

<h2>7.3 手动调整章节</h2>
<p>在大纲面板中可点击章节名重命名、拖动调整顺序、右键删除、点击「+」按钮新增章节。</p>
</div>

<!-- ==================== 八、章节写作 ==================== -->
<div class="section">
<h1>八、章节写作（Write 模式）</h1>

<h2>8.1 写作流程</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>在大纲面板中选择要写的章节。</div>
  <div class="step"><span class="step-label">步骤 2：</span>切换到「章节写作」标签页，AI 自动加载已完成章节完整内容。</div>
  <div class="step"><span class="step-label">步骤 3：</span>输入具体写作指令，或使用默认指令。</div>
  <div class="step"><span class="step-label">步骤 4：</span>点击「生成正文」开始写作。</div>
</div>

<h2>8.2 AI 审查流程</h2>

<div class="flow-step">
<div class="label">① 生成正文</div>
<p>点击「生成正文」，AI 撰写章节内容，完成后在末尾标注「【本章完】」。</p>
</div>

<div class="flow-step">
<div class="label">② AI 审查本章</div>
<p>审查项目包括：是否有无铺垫描述、人物行为是否符合性格、剧情逻辑是否连贯、环境铺垫是否充分。</p>
</div>

<div class="flow-step">
<div class="label">③ 选择操作</div>
<p>审查完成后可选择：</p>
<ul>
  <li><b>「按审查意见润色」</b> — AI 根据审查意见自动修正</li>
  <li><b>「直接插入」</b> — 跳过润色，直接保存到章节</li>
</ul>
</div>

<div class="flow-step">
<div class="label">④ 确认保存</div>
<p>润色后点击「插入润色后内容」完成保存，章节状态设为「已完成」。</p>
</div>
</div>

<!-- ==================== 九、自动创作 ==================== -->
<div class="section">
<h1>九、自动创作（Auto 模式）</h1>
<p>自动创作模式可一键生成整部小说的全部章节，涵盖推断设定→写作→审查→润色全流程，位于 AI 面板第四个标签页（火箭图标）。</p>

<h2>9.1 基础配置</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>切换到自动创作面板，在「你的小说想法」中描述故事创意。</div>
  <div class="step"><span class="step-label">步骤 2：</span>设置「预期章节数」（3-100），通过滑块调整「每章目标字数」（500-3000）。</div>
  <div class="step"><span class="step-label">步骤 3：</span>点击「AI 推断小说设定」按钮。</div>
</div>

<h2>9.2 审核并确认设定</h2>
<p>AI 完成推断后展示类型、世界观、人物设定、章节大纲，可供修改。确认后点击「确认设定，开始自动创作」。</p>

<h2>9.3 自动写作流程</h2>
<ul>
  <li>自动创建世界观、人物素材到素材面板</li>
  <li>自动将大纲解析为章节列表</li>
  <li>逐章写作 → AI 审查 → 必要时自动润色</li>
  <li>每章完成要求用户确认后进入下一章</li>
</ul>

<h2>9.4 中断与恢复</h2>
<p>写作过程中可随时点击「停止」暂停，进度自动保存。切换页面或关闭应用后返回，系统会检测已保存的进度，提供「继续上次进度」和「放弃进度」选项。选择继续后自动中止后台残留推理，从断点续写。</p>
<div class="tip-box">✓ 自动创作支持跨会话恢复，进度不会丢失。</div>

<h2>9.5 完成与后续</h2>
<p>全部章节完成后，可进入「章节写作」模式单独修改，或使用导出功能保存到本地。</p>
</div>

<!-- ==================== 十、性能监控 ==================== -->
<div class="section">
<h1>十、性能监控</h1>
<p>墨韵写作助手内置实时性能监控组件，在 AI 生成过程中提供关键指标可视化反馈。</p>

<h2>10.1 监控指标</h2>
<ul>
  <li><b>字数</b> — 实时显示当前生成内容的总字符数</li>
  <li><b>Tokens</b> — 估算的 Token 消耗量（中文字符×1.5+英文字符/4）</li>
  <li><b>速度</b> — 每秒 Token 数（tok/s），反映响应速率</li>
  <li><b>耗时</b> — 生成持续时长，超 1 分钟切换为分:秒格式</li>
  <li><b>重置</b> — 点击刷新图标（↻）可重置所有统计</li>
</ul>

<h2>10.2 覆盖范围</h2>
<p>性能监控在手动模式（设定完善、大纲生成、章节写作）和自动创作面板（推断设定、写作、审查、润色）中均可用。</p>
<div class="note-box">ⓘ 性能数据仅在 AI 生成过程中实时更新，生成完成后显示最终统计。</div>
</div>

<!-- ==================== 十一、导出正文 ==================== -->
<div class="section">
<h1>十一、导出正文</h1>
<p>墨韵写作助手支持将项目正文按章节导出为独立的 TXT 文件。</p>

<h2>11.1 导出操作</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>确保当前项目至少有一个有内容的章节。</div>
  <div class="step"><span class="step-label">步骤 2：</span>点击顶部栏右侧的「↓」下载图标按钮。</div>
  <div class="step"><span class="step-label">步骤 3：</span>选择导出目标文件夹，导出完成后显示成功提示。</div>
</div>

<h2>11.2 导出文件结构</h2>
<div class="code-block">
📂 目标文件夹/<br>
&nbsp;&nbsp;📂 项目名称/<br>
&nbsp;&nbsp;&nbsp;&nbsp;📄 第1章 标题.txt<br>
&nbsp;&nbsp;&nbsp;&nbsp;📄 第2章 标题.txt<br>
&nbsp;&nbsp;&nbsp;&nbsp;...
</div>
<p>每个 TXT 文件以 UTF-8 编码，文件头包含作品名称和章节标识。</p>

<h2>11.3 设置默认导出目录</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>进入「设置」→「导出配置」。</div>
  <div class="step"><span class="step-label">步骤 2：</span>填入路径或点击「选择文件夹」按钮。</div>
</div>
<div class="tip-box">✓ 未设置默认目录时定位到系统「文档」文件夹。</div>
</div>

<!-- ==================== 十二、上下文管理 ==================== -->
<div class="section">
<h1>十二、上下文管理</h1>
<p>墨韵写作助手将项目的设定和章节内容作为上下文发送给 AI。系统提供了实时监控和超限警告功能。</p>

<h2>12.1 上下文消耗显示</h2>
<p>在项目侧边栏的选中项目下方显示：当前消耗（如 12.5k）、上限（如 32k）、进度条和比例。</p>

<h2>12.2 设置上下文上限</h2>
<div class="step-group">
  <div class="step"><span class="step-label">步骤 1：</span>进入「设置」页面的上下文配置区域。</div>
  <div class="step"><span class="step-label">步骤 2：</span>输入数值（单位 k tokens，如 32 表示 32000），范围 1-999k。</div>
</div>

<h2>12.3 超限处理</h2>
<p>当上下文消耗超过上限时，侧边栏进度条和数值变为琥珀色并显示警告信息。此时建议增大上限值或对已完成章节进行精简。</p>
</div>

<!-- ==================== 十三、设置详解 ==================== -->
<div class="section">
<h1>十三、设置详解</h1>
<p>设置页面通过顶部栏齿轮图标进入，包含以下配置区域。</p>

<h2>13.1 AI 平台</h2>
<ul>
  <li><b>API 平台</b> — 选择服务提供商（DeepSeek / OpenAI / LM Studio / 通义千问 / Ollama）</li>
  <li><b>API Key</b> — 输入认证密钥（各平台独立保存）</li>
  <li><b>API 地址 / 模型名称</b> — 切换平台时自动填入默认值</li>
  <li><b>测试连接</b> — 验证当前配置是否可用</li>
  <li><b>系统提示词</b> — 自定义 AI 行为准则</li>
</ul>

<h2>13.2 生成参数</h2>
<ul>
  <li><b>Temperature</b>（0-2）：控制输出的随机性</li>
  <li><b>Max Tokens</b>（256-8192）：单次生成最大长度</li>
  <li><b>Top-P</b>（0-1）：核采样参数</li>
  <li><b>频率惩罚</b>（-2~2）：减少重复内容</li>
  <li><b>存在惩罚</b>（-2~2）：鼓励讨论新话题</li>
</ul>

<h2>13.3 上下文 / 章节 / 导出 / 自动保存</h2>
<ul>
  <li><b>上下文上限</b>：以 k 为单位设置（如 32k = 32000 tokens）</li>
  <li><b>每章目标字数</b>：500-3000 字，自动创作模式使用</li>
  <li><b>默认导出目录</b>：导出时默认定位的文件夹路径</li>
  <li><b>自动保存间隔</b>：10-300 秒</li>
</ul>
</div>

<!-- ==================== 十四、故障排除 ==================== -->
<div class="section">
<h1>十四、故障排除</h1>

<h2>14.1 连接失败</h2>
<ul>
  <li>检查 API Key 是否正确，注意不要多余空格</li>
  <li>验证 API 地址（DeepSeek: https://api.deepseek.com）</li>
  <li>检查网络连接，确认 API 账户余额充足</li>
</ul>

<h2>14.2 API 请求超时</h2>
<ul>
  <li>检查网络稳定性</li>
  <li>增大 Max Tokens 或切换为更轻量的模型</li>
</ul>

<h2>14.3 生成内容不符合要求</h2>
<ul>
  <li>在「系统提示词」中补充更明确的写作规则</li>
  <li>在写作指令中提供更具体的场景要求</li>
  <li>使用设定完善模式补充缺失的背景设定</li>
  <li>启用审查润色功能自动修正逻辑问题</li>
</ul>

<h2>14.4 字数偏差超限</h2>
<p>字数偏差超过 ±20% 时确认界面显示琥珀色警告，可点击「重新生成」或调整目标字数。</p>

<h2>14.5 上下文超限</h2>
<p>在设置中增大上下文上限值，或对已完成章节进行精简。</p>

<h2>14.6 应用无法启动</h2>
<ul>
  <li>检查 9527 端口是否被占用（netstat -ano）</li>
  <li>应用会自动尝试 9528</li>
  <li>确认文件结构完整，未缺失 resources/app/ 目录</li>
</ul>

<div class="doc-footer">
  <p>— 文档结束 —</p>
  <p>本使用说明由 DeepSeek 模型生成。</p>
  <p>墨韵写作助手 v1.0.0</p>
</div>
</div>

</body>
</html>`;

async function main() {
  console.log('Launching browser...');
  var browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  var page = await browser.newPage();

  await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });

  console.log('Generating PDF...');

  await page.pdf({
    path: outFile,
    format: 'A4',
    margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
    printBackground: true,
    displayHeaderFooter: false,
  });

  await browser.close();

  var stats = fs.statSync(outFile);
  console.log('PDF generated: ' + outFile);
  console.log('File size: ' + (stats.size / 1024).toFixed(1) + ' KB');
}

main().catch(function (err) {
  console.error('Failed:', err.message);
  process.exit(1);
});
