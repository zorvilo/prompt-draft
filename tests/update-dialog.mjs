import assert from "node:assert/strict";
import { createServer } from "vite";
import { createSSRApp, h, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import { NConfigProvider } from "naive-ui";
import { setup } from "@css-render/vue3-ssr";

process.env.TZ = "Asia/Shanghai";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { default: UpdateDialog } = await server.ssrLoadModule(
    "/src/layout/components/AppUpdateDialog.vue",
  );
  const updateInfo = ref({
    version: "0.1.2",
    downloaded: false,
    publishedAt: Date.parse("2026-11-26T07:30:00Z"),
    notes:
      "### 改进\n\n- 优化页面\n\n### 修复\n\n- 修复保存\n\n<script>alert(1)</script>",
  });
  const updater = {
    updateInfo,
    showUpdateDialog: ref(true),
    updateBusy: ref(false),
    updateStage: ref(""),
    updateError: ref(""),
    updateProgress: ref(),
    selectedUpdateSource: ref("gitee"),
    rememberUpdateSource: ref(true),
    downloadUpdate() {},
    installUpdate() {},
  };
  async function render() {
    const app = createSSRApp({
      render: () =>
        h(NConfigProvider, null, {
          default: () => h(UpdateDialog, { updater }),
        }),
    });
    setup(app);
    const context = {};
    const html = await renderToString(app, context);
    return html + Object.values(context.teleports ?? {}).join("");
  }
  const html = await render();
  assert.ok(html.includes("<h3>改进</h3>"));
  assert.ok(html.includes("<li>修复保存</li>"));
  assert.ok(!html.includes("### 改进"));
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(
    html.includes("2026-11-26 15:30"),
    "release timestamp uses local time",
  );
  assert.ok(html.includes("本地时间"));
  updateInfo.value.publishedAt = null;
  const missing = await render();
  assert.ok(missing.includes("未提供"));
  assert.ok(!missing.includes("Invalid Date"));
  console.log(
    "PASS update notes render safe Markdown and local publication time with missing-date fallback",
  );
} finally {
  await server.close();
}
