<template>
  <span
    class="tooltip-anchor"
    @focusin="onFocus"
    @focusout="focused = false"
    @keydown.esc="hide"
    @click="hide"
  >
    <n-tooltip
      :delay="250"
      placement="top"
      :show="focused || hovered"
      @update:show="hovered = $event"
      :style="
        multiline
          ? {
              width: '360px',
              maxWidth: 'calc(100vw - 32px)',
              boxSizing: 'border-box',
              overflowWrap: 'anywhere',
              whiteSpace: 'pre-line',
            }
          : undefined
      "
    >
      <template #trigger><slot name="trigger" /></template>
      <slot />
    </n-tooltip>
  </span>
</template>

<script setup lang="ts">
import { NTooltip } from "naive-ui";
import { ref } from "vue";
defineProps<{ multiline?: boolean }>();
const focused = ref(false);
const hovered = ref(false);
function hide() {
  hovered.value = false;
  focused.value = false;
}
function onFocus(event: FocusEvent) {
  focused.value =
    event.target instanceof Element && event.target.matches(":focus-visible");
}
</script>

<style scoped>
.tooltip-anchor {
  display: contents;
}
</style>
