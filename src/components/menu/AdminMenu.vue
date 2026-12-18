<script setup lang="ts">
import SidebarMenu from '@/components/layout/SidebarMenu.vue';
import { useUserStore } from '@/stores/user';
import type { MenuItem } from 'primevue/menuitem';
import { computed, ref } from 'vue';

const userStore = useUserStore();

const items = ref<Array<MenuItem>>([
  {
    key: 'dashboard',
    label: 'Dashboard',
    url: '/admin',
    icon: 'heroicons:squares-2x2',
  },
  {
    key: 'roster',
    label: 'Roster',
    url: '/admin/controllers',
    icon: 'heroicons:users',
  },
  {
    key: 'controller-activity',
    label: 'Controller Activity',
    url: '/admin/controllers/activity',
    icon: 'heroicons:chart-bar-square',
    requiredRoles: ['ta', 'wm'],
  },
  {
    key: 'file-menu',
    label: 'Files',
    icon: 'heroicons:document-duplicate',
    items: [
      {
        label: 'Documents',
        url: '/admin/files/documents',
        icon: 'heroicons:document-text',
      },
      {
        label: 'Downloads',
        url: '/admin/files/downloads',
        icon: 'heroicons:arrow-down-tray',
      },
    ],
  },
  {
    key: 'news',
    label: 'News',
    url: '/admin/news',
    icon: 'heroicons:newspaper',
  },
  {
    key: 'events-menu',
    label: 'Events Team',
    icon: 'heroicons:calendar',
    requiredRoles: 'ec',
    items: [
      {
        label: 'Events',
        url: '/admin/events',
        icon: 'heroicons:calendar-days',
      },
      {
        label: 'Split Map',
        url: '/admin/events/split',
        icon: 'mdi:call-split',
      },
    ],
  },
  {
    key: 'management-menu',
    label: 'Management Team',
    icon: 'heroicons:briefcase',
    requiredRoles: 'ta',
    items: [
      {
        label: 'Feedback',
        url: '/admin/feedback',
        icon: 'heroicons:star',
      },
      {
        label: 'Visitor Applications',
        url: '/admin/visitors',
        icon: 'heroicons:user-plus',
      },
      {
        label: 'Leave of Absences',
        url: '/admin/absences',
        icon: 'heroicons:arrow-right-end-on-rectangle',
      },
      {
        label: 'Action Log',
        url: '/admin/action-log',
        icon: 'heroicons:document-magnifying-glass',
      },
      {
        label: 'Users',
        url: '/admin/users',
        icon: 'heroicons:user-group',
        requiredRoles: 'datm',
      },
      {
        label: 'Discord Bot',
        url: '/admin/discord-bot',
        icon: 'heroicons:identification',
        requiredRoles: 'ta',
      },
    ],
  },
]);

const filteredItems = computed(() => {
  const filterMenu = (menuList: Array<MenuItem>): Array<MenuItem> => {
    const visible: Array<MenuItem> = [];

    for (const item of menuList) {
      if (!userStore.hasRoles(item.requiredRoles)) {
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
