<template>
  <div class="chat-event-notice" role="note">
    <div class="chat-event-notice-content">
      <component
        :is="
          notice.kind === 'model'
            ? Box
            : notice.kind === 'template'
              ? LayoutTemplate
              : notice.kind === 'provider'
                ? Plug
                : RotateCcw
        "
        :size="14"
        aria-hidden="true"
      />
      <span>{{ notice.text }}</span>
      <AppTooltip multiline
        ><template #trigger>
          <button
            type="button"
            class="chat-event-info"
            :aria-label="notice.detail"
          >
            <Info :size="12" aria-hidden="true" />
          </button>
        </template>
        {{ notice.detail }}
      </AppTooltip>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Box, Info, LayoutTemplate, Plug, RotateCcw } from "lucide-vue-next";
import AppTooltip from "@/components/AppTooltip.vue";
import type { ChatNotice } from "@/utils/workspace/chatNotices";
defineProps<{ notice: ChatNotice }>();
</script>
