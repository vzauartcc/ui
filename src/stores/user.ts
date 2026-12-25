import router from '@/router';
import { userService } from '@/services/user/user.service';
import type { IUser } from '@/services/user/user.types';
import { HTTPError } from 'ky';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export const useUserStore = defineStore('user', () => {
  const userQueryComplete = ref(false);
  const user = ref<IUser | null>(null);

  const isLoggedIn = computed(() => !!user.value?.cid);
  const hasQueryCompleted = computed(() => userQueryComplete.value);

  const hasRoles = computed(
    () =>
      (requiredRole?: Array<string> | string): boolean => {
        if (!requiredRole || requiredRole.length === 0) {
          return true;
        }

        const requiredRolesArray = Array.isArray(requiredRole)
          ? requiredRole
          : [requiredRole];

        const allowedRoles = new Set([...requiredRolesArray, 'atm', 'datm']);

        return (
          !!user.value && user.value.roleCodes.some((r) => allowedRoles.has(r))
        );
      },
  );

  const hasRating = computed(() => (requiredRating?: number): boolean => {
    if (!requiredRating || requiredRating < 0) {
      return true;
    }

    return !!user.value && user.value.rating >= requiredRating;
  });

  const isSelf = computed(
    () =>
      (cid: number): boolean =>
        !!user.value && user.value.cid === cid,
  );

  const isTrainingStaff = computed(
    () => !!user.value?.isTrainingStaff || !!user.value?.isManagement,
  );

  const isStaff = computed(
    () => !!user.value?.isStaff || !!user.value?.isManagement,
  );

  const isSeniorStaff = computed(
    () => !!user.value?.isSeniorStaff || !!user.value?.isManagement,
  );

  const isManagement = computed(() => !!user.value?.isManagement);

  const isEventsTeam = computed(
    () => !!user.value?.isEventsTeam || !!user.value?.isManagement,
  );

  const isFacilityTeam = computed(
    () => !!user.value?.isFacilityTeam || !!user.value?.isManagement,
  );

  const isInstructor = computed(
    () => !!user.value?.isInstructor || !!user.value?.isManagement,
  );

  const isInstructorAssistant = computed(
    () => !!user.value?.isInstructorAssistant || !!user.value?.isManagement,
  );

  async function getUser(force = false): Promise<IUser | null> {
    if (hasQueryCompleted.value && !force) {
      return user.value;
    }

    try {
      const data = await userService.getSelf();
      user.value = data;
      userQueryComplete.value = true;
      return data;
    } catch (error) {
      if (error instanceof HTTPError) {
        if (error.response.status === 401) {
          user.value = null;
          userQueryComplete.value = true;
          return null;
        }
        console.error('[store] error getting user', error);
      } else {
        console.error('[store] non-http error getting user', error);
      }
      throw error;
    }
  }

  async function logout() {
    try {
      await userService.processLogout();
      user.value = null;

      await router.push('/');
    } catch (error) {
      console.error('[store] error logging out', error);
    }
  }

  async function invalidateSession() {
    user.value = null;

    const requiresAuth = router.currentRoute.value.matched.some(
      (record) =>
        record.meta.loggedIn ||
        record.meta.isAdmin ||
        record.meta.isEventsTeam ||
        record.meta.isTrainingStaff ||
        record.meta.isStaffOrTrainingStaff,
    );

    if (requiresAuth) {
      await router.push('/');
    }
  }

  return {
    hasQueryCompleted,
    isLoggedIn,
    user,
    getUser,
    logout,
    invalidateSession,
    hasRoles,
    hasRating,
    isSelf,
    isTrainingStaff,
    isStaff,
    isSeniorStaff,
    isManagement,
    isEventsTeam,
    isFacilityTeam,
    isInstructor,
    isInstructorAssistant,
  };
});
