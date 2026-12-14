<template>
  <section class="preference-group" aria-labelledby="shortcuts-heading">
    <div class="preference-heading">
      <h2 id="shortcuts-heading">快捷键</h2>
      <n-button
        size="tiny"
        quaternary
        :disabled="saving"
        @click="update({ ...defaultShortcuts })"
        >全部恢复默认</n-button
      >
    </div>
    <div class="preference-card">
      <template v-for="action in shortcutActions" :key="action.id">
        <div class="shortcut-setting">
          <div class="preference-row">
            <h3>{{ action.label }}</h3>
            <div class="shortcut-actions">
              <AppTooltip
                ><template #trigger
                  ><n-button
                    class="shortcut-recorder"
                    :class="{
                      'is-recording': recording === action.id,
                      'has-error': feedbackAction === action.id && !!error,
                    }"
                    :aria-invalid="feedbackAction === action.id && !!error"
                    :aria-label="'修改' + action.label + '快捷键'"
                    :aria-pressed="recording === action.id"
                    :disabled="saving"
                    @click="start(action.id)"
                    @blur="finish(action.id)"
                  >
                    <span
                      v-if="
                        recording === action.id &&
                        !candidate &&
                        action.id !== 'newlineAlternate'
                      "
                      >请按下快捷键</span
                    >
                    <span
                      v-else-if="
                        !(recording === action.id
                          ? candidate
                          : { ...defaultShortcuts, ...data.shortcuts }[
                              action.id
                            ])
                      "
                      >未设置</span
                    >
                    <span v-else class="shortcut-keys">
                      <template
                        v-for="(key, index) in shortcutLabels(
                          recording === action.id
                            ? candidate
                            : { ...defaultShortcuts, ...data.shortcuts }[
                                action.id
                              ],
                        )"
                        :key="key"
                      >
                        <span v-if="index > 0" class="muted" aria-hidden="true"
                          >+</span
                        >
                        <kbd>{{ key }}</kbd>
                      </template>
                    </span>
                  </n-button></template
                >{{
                  action.id === "newlineAlternate"
                    ? "点击修改，按 Backspace 清空"
                    : "点击修改快捷键"
                }}</AppTooltip
              >
              <n-button
                size="tiny"
                quaternary
                v-if="
                  { ...defaultShortcuts, ...data.shortcuts }[action.id] !==
                  defaultShortcuts[action.id]
                "
                :disabled="saving || recording === action.id"
                @click="restore(action.id)"
                >恢复默认</n-button
              >
            </div>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppTooltip from "@/components/AppTooltip.vue";
import { NButton, useMessage } from "naive-ui";
import { onMounted, onUnmounted, ref } from "vue";
import type { Workspace } from "@/api/desktop";
import {
  defaultShortcuts,
  shortcutActions,
  shortcutError,
  shortcutFromEvent,
  shortcutLabels,
  type ShortcutAction,
} from "@/config/shortcuts";

const props = defineProps<{
  data: Workspace;
  updateShortcuts: (
    value: NonNullable<Workspace["shortcuts"]>,
  ) => Promise<boolean>;
}>();
const message = useMessage();
const recording = ref<ShortcutAction>();
const candidate = ref("");
const feedbackAction = ref<ShortcutAction>();
const error = ref("");
const saving = ref(false);
function start(action: ShortcutAction) {
  if (saving.value) return;
  feedbackAction.value = action;
  recording.value = action;
  candidate.value =
    action === "newlineAlternate"
      ? { ...defaultShortcuts, ...props.data.shortcuts }.newlineAlternate
      : "";
  error.value = "";
}
function capture(event: KeyboardEvent) {
  if (!recording.value) return;
  event.stopImmediatePropagation();
  if (event.isComposing || event.keyCode === 229) return;
  if (
    event.key === "Tab" ||
    (event.key === "Enter" &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.shiftKey &&
      (event.target as HTMLElement)?.closest("button:not(.shortcut-recorder)"))
  )
    return;
  event.preventDefault();
  if (event.repeat || saving.value) return;
  if (event.key === "Escape") {
    recording.value = undefined;
    feedbackAction.value = undefined;
    return;
  }
  if (["Control", "Alt", "Shift", "Meta"].includes(event.key)) return;
  candidate.value =
    recording.value === "newlineAlternate" && event.key === "Backspace"
      ? ""
      : shortcutFromEvent(event);
  error.value = shortcutError(candidate.value, recording.value);
  const other = shortcutActions.find(
    (item) =>
      !!candidate.value &&
      item.id !== recording.value &&
      candidate.value ===
        { ...defaultShortcuts, ...props.data.shortcuts }[item.id],
  );
  if (!error.value && other)
    error.value = "与「" + other.label + "」冲突，请换一个组合。";
  if (error.value) message.warning(error.value);
}
async function update(value: NonNullable<Workspace["shortcuts"]>) {
  saving.value = true;
  try {
    if (await props.updateShortcuts(value)) {
      recording.value = undefined;
      feedbackAction.value = undefined;
      message.success("快捷键已保存");
    } else {
      error.value = "保存失败，原快捷键已保留，请重新录入后重试。";
      message.error(error.value);
    }
  } catch {
    error.value = "保存失败，原快捷键已保留，请重新录入后重试。";
    message.error(error.value);
  } finally {
    saving.value = false;
  }
}
async function finish(action: ShortcutAction) {
  if (recording.value !== action || saving.value) return;
  recording.value = undefined;
  if (error.value) return;
  const current = { ...defaultShortcuts, ...props.data.shortcuts };
  if (
    (!candidate.value && action !== "newlineAlternate") ||
    candidate.value === current[action]
  ) {
    feedbackAction.value = undefined;
    return;
  }
  await update({ ...current, [action]: candidate.value });
}
function restore(action: ShortcutAction) {
  const next = {
    ...defaultShortcuts,
    ...props.data.shortcuts,
    [action]: defaultShortcuts[action],
  };
  if (
    new Set(Object.values(next).filter(Boolean)).size !==
    Object.values(next).filter(Boolean).length
  ) {
    message.warning("默认快捷键已被另一操作使用，请先调整该操作。");
    return;
  }
  void update(next);
}
onMounted(() => window.addEventListener("keydown", capture, true));
onUnmounted(() => window.removeEventListener("keydown", capture, true));
</script>
