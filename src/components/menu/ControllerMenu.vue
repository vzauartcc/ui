<script setup lang="ts">
import SidebarMenu from '@/components/layout/SidebarMenu.vue';
import { useUserStore } from '@/stores/user';
import type { MenuItem } from 'primevue/menuitem';
import { computed, ref } from 'vue';

const items = ref([
  {
    key: 'dashboard',
    label: 'Dashboard',
    url: '/dash',
    icon: 'heroicons:squares-2x2',
  },
  {
    key: 'training-menu',
    label: 'Training',
    icon: 'heroicons:academic-cap',
    items: [
      {
        label: 'Training Sessions',
        url: '/dash/training',
        icon: 'heroicons:document-text',
      },
      {
        label: 'Training Waitlist',
        url: '/dash/training/waitlist',
        icon: 'heroicons:queue-list',
      },
      {
        label: 'Written Exam Center',
        url: '/dash/training/exams',
        icon: 'heroicons:clipboard-document-check',
      },
      {
        label: 'Practical Exams',
        url: '/dash/training/rating-exams',
        icon: 'heroicons:clipboard-document-list',
      },
    ],
  },
  {
    key: 'feedback',
    label: 'Feedback',
    url: '/dash/feedback',
    icon: 'heroicons:star',
  },
  {
    key: 'oi',
    label: 'Available Operating Initials',
    url: '/dash/available-operating-initials',
    icon: 'heroicons:cube-transparent',
  },
  {
    key: 'split',
    label: 'Split Map',
    url: '/dash/split-map',
    icon: 'mdi:call-split',
    requiredRating: 5,
  },
]);

const userStore = useUserStore();

const filteredItems = computed(() => {
  const filterMenu = (menuList: Array<MenuItem>): Array<MenuItem> => {
    const visible: Array<MenuItem> = [];

    for (const item of menuList) {
      if (!userStore.hasRating(item.requiredRating)) {
        continue;
      }

      visible.push(
        item.items ? { ...item, items: filterMenu(item.items) } : item,
      );
    }

    return visible;
  };

  return filterMenu(items.value);
});
</script>

<template>
  <SidebarMenu :filteredItems="filteredItems" />
</template>

<style lang="css" scoped></style>
