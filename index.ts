#!/usr/bin/env bun

import { $ } from "bun";
import { existsSync, mkdirSync } from "fs";
import { join } from "path";
import { homedir } from "os";

// 设置中文环境变量
process.env.LANG = "zh_CN.UTF-8";
process.env.LC_ALL = "zh_CN.UTF-8";

const VIDEOS_DIR = join(homedir(), "Videos");

// 确保目录存在
if (!existsSync(VIDEOS_DIR)) {
  mkdirSync(VIDEOS_DIR, { recursive: true });
}

// 检查是否正在录制
async function isRecording(): Promise<boolean> {
  try {
    await $`pgrep -x wf-recorder`;
    return true;
  } catch {
    return false;
  }
}

// 停止录制
async function stopRecording(): Promise<void> {
  await $`pkill -INT wf-recorder`;
  await $`notify-send "✅ 录屏已保存" "文件保存至 ~/Videos/"`;
}

// 显示确认对话框
async function showStopDialog(): Promise<boolean> {
  const proc = Bun.spawn(["zenity", "--question",
    "--title=录屏中",
    "--text=正在录制...\n要停止吗？",
    "--ok-label=停止",
    "--cancel-label=继续"
  ], { env: process.env });

  const exitCode = await proc.exited;
  return exitCode === 0;
}

// 选择录制模式
async function selectMode(): Promise<string | null> {
  const proc = Bun.spawn(["zenity", "--list",
    "--title=录屏工具",
    "--column=模式",
    "--column=说明",
    "--width=300",
    "--height=200",
    "区域", "拖动选择录制区域",
    "全屏", "录制整个屏幕",
  ], { env: process.env });

  const exitCode = await proc.exited;
  const output = await new Response(proc.stdout).text();

  if (exitCode !== 0) return null;

  const mode = output.trim();
  if (mode === "取消" || mode === "") return null;

  return mode;
}

// 选择音频
async function selectAudio(): Promise<string | null> {
  const proc = Bun.spawn(["zenity", "--list",
    "--title=音频设置",
    "--column=选项",
    "--column=说明",
    "--width=300",
    "--height=250",
    "无音频", "仅录制画面",
    "系统音频", "录制系统声音",
    "麦克风", "录制麦克风",
  ], { env: process.env });

  const exitCode = await proc.exited;
  const output = await new Response(proc.stdout).text();

  if (exitCode !== 0) return null;

  const audio = output.trim();
  if (audio === "取消" || audio === "") return null;

  return audio;
}

// 使用 slurp 选择区域
async function selectRegion(): Promise<string | null> {
  const result = await $`slurp`.nothrow();

  if (result.exitCode !== 0 || result.stdout.toString().trim() === "") {
    await $`notify-send "❌ 取消录制" "未选择区域"`;
    return null;
  }

  return result.stdout.toString().trim();
}

// 开始录制
async function startRecording(mode: string, audio: string): Promise<void> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "").slice(0, 15);
  const file = join(VIDEOS_DIR, `rec_${timestamp}.mp4`);

  const args: string[] = ["wf-recorder"];

  // 音频设置
  switch (audio) {
    case "系统音频":
      args.push("--audio");
      break;
    case "麦克风":
      args.push("--audio", "--audio-device=default");
      break;
  }

  // 模式设置
  if (mode === "区域") {
    const geometry = await selectRegion();
    if (!geometry) return;
    args.push("-g", geometry);
  }

  args.push("-f", file);

  // 后台启动录制
  const cmd = args.join(" ");
  Bun.spawn(["sh", "-c", `${cmd} &`]);

  await $`notify-send "🔴 开始录屏" "模式: ${mode} | 音频: ${audio}\n按 Mod+Shift+S 停止" --urgency=critical`;
}

// 主函数
async function main(): Promise<void> {
  // 检查是否正在录制
  if (await isRecording()) {
    const shouldStop = await showStopDialog();
    if (shouldStop) {
      await stopRecording();
    }
    return;
  }

  // 选择模式
  const mode = await selectMode();
  if (!mode) return;

  // 选择音频
  const audio = await selectAudio();
  if (!audio) return;

  // 开始录制
  await startRecording(mode, audio);
}

// 运行
main().catch(console.error);
