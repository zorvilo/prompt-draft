<template>
  <div class="prompt-workspace" :class="{ 'is-chat': mode === 'chat' }">
    <div class="modification-toolbar">
      <div class="modification-heading">
        <slot name="heading" />
      </div>
      <div class="mode-switch" role="group" aria-label="提示词修改方式">
        <div
          v-for="item in [
            {
              value: 'draft' as const,
              label: '模板优化',
              description:
                '填写原稿并选择模板，生成后可预览优化稿，或对比修改前后的内容。',
              icon: Columns2,
            },
            {
              value: 'chat' as const,
              label: '连续对话',
              description: '围绕当前草稿继续提问，或从新的需求开始对话。',
              icon: MessagesSquare,
            },
          ]"
          :key="item.value"
          class="mode-option"
        >
          <AppTooltip multiline
            ><template #trigger
              ><n-button
                quaternary
                :aria-pressed="mode === item.value"
                @click="selectMode(item.value)"
              >
                <template #icon
                  ><component :is="item.icon" aria-hidden="true"
                /></template>
                {{ item.label }}
              </n-button> </template
            >{{ item.description }}</AppTooltip
          >
        </div>
      </div>
    </div>
    <div
      v-if="mode === 'draft'"
      class="pane-tabs"
      role="group"
      aria-label="选择稿件"
    >
      <button :aria-pressed="pane === 'source'" @click="pane = 'source'">
        原稿 <small>{{ Array.from(before).length }} 字</small>
      </button>
      <button :aria-pressed="pane === 'result'" @click="pane = 'result'">
        优化稿
      </button>
    </div>
    <div
      v-if="mode === 'draft'"
      class="draft-comparison-panels"
      :data-pane="pane"
    >
      <section class="draft-text-panel">
        <header>
          <h2>原稿</h2>
          <span>{{ Array.from(before).length }} 字</span>
        </header>
        <n-input
          v-model:value="before"
          @keydown="onSubmitKeydown"
          type="textarea"
          :resizable="false"
          :bordered="false"
          :maxlength="30000"
          :input-props="{
            'aria-label': '原稿',
          }"
          placeholder="写下你的目标、背景，以及希望 AI 交付什么。"
        />
      </section>
      <section class="draft-text-panel">
        <header>
          <h2>优化稿</h2>
          <div class="output-view-toolbar">
            <n-button-group aria-label="修改结果显示方式"
              ><n-button
                v-for="item in [
                  ['preview', '预览'],
                  ['source', '原文'],
                  ['compare', '对比'],
                ] as const"
                :key="item[0]"
                size="small"
                quaternary
                :aria-pressed="display === item[0]"
                @click="display = item[0]"
                >{{ item[1] }}</n-button
              ></n-button-group
            >
            <div class="output-file-actions">
              <AppTooltip
                ><template #trigger
                  ><n-button
                    size="small"
                    quaternary
                    :disabled="!resultReply || !!request"
                    aria-label="查看优化稿对应的回复"
                    @click="viewResultReply"
                    ><template #icon
                      ><Eye
                        aria-hidden="true" /></template></n-button></template
                >查看优化稿对应的回复</AppTooltip
              >

              <AppTooltip
                ><template #trigger
                  ><n-button
                    size="small"
                    quaternary
                    :disabled="!output"
                    aria-label="复制优化稿"
                    @click="emit('copy', output)"
                    ><template #icon
                      ><Copy
                        aria-hidden="true" /></template></n-button></template
                >复制优化稿</AppTooltip
              >
              <slot name="actions" />
              <AppTooltip
                ><template #trigger
                  ><n-button
                    size="small"
                    quaternary
                    :disabled="!output"
                    aria-label="放大查看优化稿"
                    @click="emit('expand')"
                    ><template #icon
                      ><Maximize2
                        aria-hidden="true" /></template></n-button></template
                >放大查看优化稿</AppTooltip
              >
            </div>
          </div>
        </header>
        <div
          v-if="request && !request.text"
          class="optimization-waiting"
          role="status"
          aria-live="polite"
        >
          <n-spin :size="22" />
          <strong>正在优化提示词</strong>
          <span>等待模型回复，内容将在这里逐步显示</span>
        </div>
        <div
          v-else-if="request"
          class="modification-output"
          tabindex="0"
          aria-label="正在生成的优化稿"
          :aria-busy="true"
        >
          <pre>{{ request.text }}</pre>
        </div>
        <result-comparison
          v-else-if="output && display === 'compare'"
          :source="before"
          :result="output"
        />
        <div
          v-else-if="output && display === 'preview'"
          class="modification-output markdown-body"
          tabindex="0"
          aria-label="修改结果预览"
          v-html="render(output)"
        ></div>
        <pre
          v-else-if="output"
          class="modification-output plain-output"
          tabindex="0"
          >{{ output }}</pre>
        <div v-else class="modification-empty">
          <Columns2 :size="24" aria-hidden="true" /><strong>等待优化</strong
          ><span>写好原稿，选择模板后点击「确认优化」</span>
        </div>
      </section>
    </div>

    <ChatConversation
      v-else
      :draft="draft"
      :request="request"
      :visible-ids="visibleIds"
      @copy="emit('copy', $event)"
      @download="emit('download', $event)"
      @select="jumpToMessage"
      @scroll="updateVisibleMessages"
      @scroll-element="(element) => (chatScroll = element)"
    />
    <div
      :class="
        mode === 'chat' ? 'modification-composer' : 'draft-generation-controls'
      "
    >
      <n-input
        v-if="mode === 'chat'"
        v-model:value="input"
        type="textarea"
        :autosize="{ minRows: 2, maxRows: 5 }"
        :bordered="false"
        :maxlength="startingChat && !request ? 30000 : 4000"
        :input-props="{ 'aria-label': '对话消息' }"
        @keydown="onSubmitKeydown"
        placeholder="描述需求、讨论方向，或告诉我哪里需要修改…"
      />
      <div class="modification-composer-tools">
        <slot name="template" /><slot name="models" />
        <AppTooltip
          multiline
          v-if="
            mode === 'chat' && contextUsage && (contextUsage.tokens ?? 0) > 0
          "
          ><template #trigger>
            <button
              type="button"
              class="context-usage"
              :class="{
                'is-warning': contextUsage.ratio >= contextWarningRatio,
                'is-exceeded': contextUsage.exceeded,
              }"
              :aria-label="`应用上下文用量 ${Math.round(contextUsage.ratio * 100)}%，${contextUsage.tokens ?? '未知'} Token`"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <circle class="context-usage-track" cx="10" cy="10" r="7" />
                <circle
                  cx="10"
                  cy="10"
                  r="7"
                  pathLength="100"
                  :stroke-dasharray="`${Math.min(100, contextUsage.ratio * 100)} 100`"
                  transform="rotate(-90 10 10)"
                />
              </svg>
            </button>
          </template>
          <div class="context-usage-detail context-usage-compact">
            <span>上下文参考预算：</span>
            <strong
              >{{ Math.round(contextUsage.ratio * 100) }}% 已用（剩余
              {{
                Math.max(0, 100 - Math.round(contextUsage.ratio * 100))
              }}%）</strong
            >
            <span
              >已用
              {{ formatContextTokens(contextUsage.tokens ?? 0) }} Token，共
              {{ formatContextTokens(contextTokenBudget) }}</span
            >
          </div>
        </AppTooltip>
        <AppTooltip
          ><template #trigger
            ><n-button
              class="submit-action"
              :circle="mode === 'chat'"
              :class="{
                'chat-send-button': mode === 'chat',
                'optimization-action': mode === 'draft',
              }"
              type="primary"
              :disabled="!request && !canSend"
              :aria-label="actionLabel"
              :aria-description="actionHint"
              @click="request ? emit('cancel') : emit('generate')"
              ><template #icon
                ><Square v-if="request" :size="18" aria-hidden="true" /><ArrowUp
                  v-else
                  :size="18"
                  aria-hidden="true" /></template
              ><span v-if="mode === 'draft'">{{ actionLabel }}</span></n-button
            > </template
          >{{ actionHint }}</AppTooltip
        >
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppTooltip from "@/components/AppTooltip.vue";
import { useChatScroll } from "@/views/workspace/hooks/useChatScroll";
import type { GenerationRequest } from "@/views/workspace/types";
import ChatConversation from "./ChatConversation.vue";

import {
  ArrowUp,
  Columns2,
  Copy,
  Eye,
  Maximize2,
  MessagesSquare,
  Square,
} from "lucide-vue-next";
import { renderMarkdown } from "@/utils/markdown";
import { NButton, NButtonGroup, NInput, NSpin } from "naive-ui";
import { computed, nextTick, ref, watch } from "vue";
import type { Draft, ModificationMode } from "@/api/desktop";
import {
  defaultShortcuts,
  shortcutFromEvent,
  shortcutLabels,
} from "@/config/shortcuts";
import {
  contextTokenBudget,
  contextWarningRatio,
} from "@/utils/workspace/contextBudget";
import { changeMode, currentResultReply } from "@/utils/workspace/conversation";
import ResultComparison from "./ResultComparison.vue";

function formatContextTokens(tokens: number) {
  if (tokens < 1000) return String(tokens);
  return `${Math.floor(tokens / 10) / 100}K`;
}

const props = defineProps<{
  request?: GenerationRequest;
  templateName?: string;
  contextUsage?: {
    tokens?: number;
    ratio: number;
    exceeded: boolean;
  };
  sendShortcut?: string;
  newlineBindings?: string[];
}>();
const draft = defineModel<Draft>("draft", { required: true });
const emit = defineEmits<{
  generate: [];
  copy: [content: string];
  download: [content: string];
  expand: [];
  cancel: [];
}>();

const mode = computed(() => draft.value.dialogue?.mode ?? "draft");
const output = computed(() => draft.value.result);
const messages = computed(() => draft.value.messages);
const startingChat = computed(
  () => mode.value === "chat" && !draft.value.result && !messages.value.length,
);
const input = computed({
  get: () =>
    draft.value.dialogue?.chatInput ??
    (startingChat.value ? draft.value.source : ""),
  set: (value: string) => {
    draft.value.dialogue ??= {};
    draft.value.dialogue.chatInput = value;
  },
});
const before = computed({
  get: () => draft.value.source,
  set: (value: string) => {
    draft.value.source = value;
  },
});
const pane = ref<"source" | "result">(props.request ? "result" : "source");
watch(
  () => !!props.request,
  (active) => {
    if (mode.value === "draft") {
      if (active) pane.value = "result";
      else if (!draft.value.result) pane.value = "source";
    }
  },
);
const display = ref<"preview" | "source" | "compare">("preview");
const render = renderMarkdown;
const canSend = computed(
  () =>
    !props.request &&
    (mode.value === "draft"
      ? !!draft.value.source.trim()
      : !!input.value.trim()),
);
const sendShortcut = computed(
  () => props.sendShortcut ?? defaultShortcuts.optimize,
);
const newlineShortcuts = computed(
  () =>
    props.newlineBindings ?? [
      defaultShortcuts.newline,
      defaultShortcuts.newlineAlternate,
    ],
);
const actionLabel = computed(() =>
  props.request ? "停止生成" : mode.value === "chat" ? "发送消息" : "确认优化",
);
const actionHint = computed(() =>
  props.request
    ? actionLabel.value
    : shortcutLabels(sendShortcut.value).join(" + ") +
      (mode.value === "chat" ? " 发送，" : " 优化，") +
      newlineShortcuts.value.join(" / ") +
      " 换行",
);
async function onSubmitKeydown(event: KeyboardEvent) {
  const binding = shortcutFromEvent(event);
  if (
    newlineShortcuts.value.includes(binding) &&
    !event.isComposing &&
    event.keyCode !== 229 &&
    !event.defaultPrevented &&
    event.target instanceof HTMLTextAreaElement
  ) {
    event.preventDefault();
    const textarea = event.target;
    const { selectionStart, selectionEnd, value, maxLength } = textarea;
    const text =
      value.slice(0, selectionStart) + "\n" + value.slice(selectionEnd);
    if (maxLength >= 0 && text.length > maxLength) return;
    if (mode.value === "chat") input.value = text;
    else before.value = text;
    await nextTick();
    textarea.setSelectionRange(selectionStart + 1, selectionStart + 1);
    return;
  }
  if (
    binding !== sendShortcut.value ||
    event.isComposing ||
    event.keyCode === 229 ||
    event.defaultPrevented
  )
    return;

  event.preventDefault();
  if (!event.repeat && canSend.value) emit("generate");
}
const { chatScroll, visibleIds, updateVisibleMessages, jumpToMessage } =
  useChatScroll(draft, mode, props);
const resultReply = computed(() => currentResultReply(draft.value));

async function viewResultReply() {
  const reply = resultReply.value;
  if (!reply || props.request) return;
  changeMode(draft.value, "chat");
  await nextTick();
  jumpToMessage(reply.id);
}
watch(
  () => draft.value.id,
  () => {
    pane.value = props.request ? "result" : "source";
    display.value = "preview";
  },
);
async function selectMode(value: ModificationMode) {
  changeMode(draft.value, value);
  if (value === "chat") {
    await nextTick();
    chatScroll.value?.scrollTo({ top: chatScroll.value.scrollHeight });
    updateVisibleMessages();
  }
}
</script>
