import { isRef, watch } from 'vue';

function updateTitle(val: string | null) {
  document.title = val ? `${val} | Chicago ARTCC` : 'Chicago ARTCC';
}

export function useTitle(title: string) {
  if (isRef(title)) {
    watch(title, (newVal: string | null) => updateTitle(newVal), {
      immediate: true,
    });
  } else {
    updateTitle(title);
  }
}
