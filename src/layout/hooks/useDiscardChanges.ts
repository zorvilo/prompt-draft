import { useDialog } from "naive-ui";
import { watch, type Ref } from "vue";

// 表单切换时只保留初始配置。密钥单独判断是否已输入，不做副本。
export function useDiscardChanges(
  form: Ref<unknown>,
  busy: Ref<boolean>,
  hasInput = () => false,
) {
  const dialog = useDialog();
  let original: string | undefined;
  watch(
    form,
    (value) => {
      original = JSON.stringify(value);
    },
    { immediate: true, flush: "sync" },
  );
  let pending: Promise<boolean> | undefined;
  return function canLeave() {
    if (busy.value) return false;
    if (!form.value || (!hasInput() && JSON.stringify(form.value) === original))
      return true;
    pending ??= new Promise<boolean>((resolve) => {
      dialog.warning({
        title: "放弃未保存的修改？",
        content: "离开后，本次编辑的内容将丢失。",
        positiveText: "放弃修改",
        negativeText: "继续编辑",
        maskClosable: false,
        onPositiveClick: () => resolve(true),
        onNegativeClick: () => resolve(false),
        onAfterLeave: () => resolve(false),
      });
    }).finally(() => {
      pending = undefined;
    });
    return pending;
  };
}
