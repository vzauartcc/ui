<script setup lang="ts">
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import { controllerService } from '@/services/controller/controller.service';
import type {
  ICertification,
  IController,
} from '@/services/controller/controller.types';
import { eventService } from '@/services/events/events.service';
import type {
  IPosition,
  IPositions,
  ISignup,
} from '@/services/events/events.types';
import { feedbackService } from '@/services/feedback/feedback.service';
import type { IFeedbackController } from '@/services/feedback/feedback.types';
import { useTitle } from '@/utils/title';
import { toastSuccess } from '@/utils/toast';
import { Icon } from '@iconify/vue';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Dialog from 'primevue/dialog';
import Divider from 'primevue/divider';
import FloatLabel from 'primevue/floatlabel';
import ProgressSpinner from 'primevue/progressspinner';
import Select from 'primevue/select';
import Tag from 'primevue/tag';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

useTitle('Position Assignments');

const route = useRoute();
const slug =
  (Array.isArray(route.params.slug)
    ? route.params.slug[0]
    : route.params.slug) || '';

const certifications = ref<Array<ICertification>>([]);
const eventData = ref<IPositions | null>(null);
const controllers = ref<Array<IFeedbackController>>([]);

onMounted(async () => {
  try {
    const data = await controllerService.getCertifications();

    certifications.value = data;
  } catch (error) {
    console.error('error getting certifications', error);
  }

  getEventData();

  try {
    const data = await feedbackService.getControllerList();

    controllers.value = data;
  } catch (error) {
    console.error('error getting controllers', error);
  }
});

const signupData = computed(() => {
  if (!eventData.value) {
    return [];
  }
  const list = eventData.value.signups.map((s) => ({
    ...s,
    name: s.user.name,
  }));
  return [{ cid: null, name: 'Unassigned' }, ...list];
});

const assignedCids = computed(
  () =>
    new Set(
      (eventData.value?.positions ?? [])
        .map((p) => p.takenBy)
        .filter((cid): cid is number => cid !== null && cid !== undefined),
    ),
);

const getEventData = async () => {
  try {
    const data = await eventService.getPositionData(slug);

    eventData.value = data;
  } catch (error) {
    console.error('error getting event data', error);
  }
};

const deleteSignupVisible = ref(false);
const deleteSignupData = ref<ISignup | null>(null);
const loadDeleteSignup = (data: ISignup) => {
  deleteSignupData.value = data;
  deleteSignupVisible.value = true;
};
const closeDeleteSignup = () => {
  deleteSignupVisible.value = false;
  deleteSignupData.value = null;
};

const { isSubmitting: isDeletingSignup, execute: executeDeleteSignup } =
  useAsyncSubmit();

const deleteSignup = async () => {
  if (!deleteSignupData.value) {
    return;
  }
  const data = deleteSignupData.value;

  await executeDeleteSignup(async () => {
    await eventService.manuallyDeleteSignup(slug, data.cid);

    closeDeleteSignup();
    toastSuccess('Signup Deleted!', 'Successfully deleted the signup.');
    getEventData();
  });
};

const manualSignupVisible = ref(false);
const manualSignupData = ref({ cid: 0 });
const { isSubmitting: isSavingManualSignup, execute: executeSaveManualSignup } =
  useAsyncSubmit();

const saveManualSignup = async () => {
  if (manualSignupData.value.cid < 1) {
    return;
  }

  await executeSaveManualSignup(async () => {
    await eventService.manuallySignUp(slug, manualSignupData.value.cid);

    closeManualSignup();
    toastSuccess('Sign Up Saved!', 'Successfully saved the sign up.');
    getEventData();
  });
};

const closeManualSignup = () => {
  manualSignupVisible.value = false;
  manualSignupData.value = { cid: 0 };
};

const getAssignedPosition = (cid: number) => {
  const positions = (eventData.value?.positions ?? [])
    .filter((p) => p.takenBy === cid)
    .map((p) => p.pos);

  return positions.length ? positions.join(', ') : 'None';
};

const duplicatedAssignments = computed(() => {
  const counts = new Map<number, number>();

  for (const position of eventData.value?.positions ?? []) {
    if (!position.takenBy) {
      continue;
    }

    counts.set(position.takenBy, (counts.get(position.takenBy) ?? 0) + 1);
  }

  const duplicated = new Set<number>();

  for (const [cid, count] of counts) {
    if (count > 1) {
      duplicated.add(cid);
    }
  }

  return duplicated;
});

const getRowColor = (data: IPosition) => {
  if (data.takenBy && duplicatedAssignments.value.has(data.takenBy)) {
    return 'bg-amber-100 dark:bg-amber-900/50';
  }

  if (!data.takenBy) {
    return 'bg-red-100 dark:bg-red-950/40';
  }
};

const { execute: executeAssignPosition } = useAsyncSubmit();

const assignPosition = async (newVal: number | null, posData: IPosition) => {
  if (!eventData.value) {
    return;
  }

  await executeAssignPosition(async () => {
    await eventService.assignPosition(slug, posData._id, newVal);

    if (newVal) {
      toastSuccess(
        'Position Assigned!',
        `Successfully assigned the ${posData.pos} position.`,
      );
    } else {
      toastSuccess(
        'Position Unassigned!',
        `Successfully unassigned the ${posData.pos} position.`,
      );
    }

    getEventData();
  });
};

const sendEventVisible = ref(false);

const { isSubmitting: isSendingEvent, execute: executeSendEvent } =
  useAsyncSubmit();

const sendEvent = async () => {
  await executeSendEvent(async () => {
    await eventService.sendEvent(slug);

    toastSuccess('Event Sent!', 'Event has been sent to the Discord channel.');
    sendEventVisible.value = false;
  });
};

const { isSubmitting: isClosingSignups, execute: executeCloseSignups } =
  useAsyncSubmit();

const closeSignups = async () => {
  await executeCloseSignups(async () => {
    await eventService.closeSignups(slug, false);

    if (eventData.value) {
      eventData.value.open = false;
    }
  });
};

const { isSubmitting: isOpeningSignups, execute: executeOpenSignups } =
  useAsyncSubmit();

const openSignups = async () => {
  await executeOpenSignups(async () => {
    await eventService.closeSignups(slug, true);

    if (eventData.value) {
      eventData.value.open = true;
    }
  });
};

const showEndorsements = (controller: IController): Array<ICertification> => {
  if (eventData.value?.requiresEventEndorsement) {
    return controller.certifications.filter((c) => c.code.endsWith('e'));
  }

  const val = controller.certifications
    .filter((c) => !c.code.endsWith('e'))
    .sort((a, b) => b.order - a.order)[0];

  if (!val) {
    return [] as Array<ICertification>;
  }

  return [val];
};
</script>

<template>
  <ProgressSpinner v-if="!eventData" />
  <Card v-else>
    <template #title
      >Position Assignments - <b>{{ eventData.name }}</b></template
    >
    <template #content>
      <DataTable :value="eventData.signups" stripedRows size="small">
        <template #header>
          <span class="text-xl flex justify-center">Signups</span>
          <div class="flex justify-between">
            <Button
              v-if="eventData.open"
              label="Close Signups"
              severity="danger"
              @click="closeSignups"
              :loading="isClosingSignups" />
            <Button
              v-else
              label="Open Signups"
              severity="success"
              @click="openSignups"
              :loading="isOpeningSignups" />
            <Button label="New Signup" @click="manualSignupVisible = true" />
          </div>
        </template>

        <template #empty>
          <p>There are no sign ups for this event yet.</p>
        </template>

        <Column field="user" header="Controller">
          <template #body="{ data }">
            <router-link :to="`/controllers/${data.user.cid}`">
              <span class="font-bold">{{ data.user.name }}</span>
            </router-link>
          </template>
        </Column>
        <Column field="user.ratingShort" header="Rating" />
        <Column
          field="eventEndorsements"
          :header="`${eventData.requiresEventEndorsement ? 'Event ' : ''}Endorsements`">
          <template #body="{ data }">
            <div class="flex gap-1">
              <Tag
                v-if="data.user.roleCodes?.includes('ace')"
                value="ACE Team"
                class="h-8 min-h-2 flex items-center justify-center text-center whitespace-nowrap border-0 bg-[#cd7f32] font-semibold text-white" />
              <div v-for="end of showEndorsements(data.user)" :key="end._id">
                <Tag
                  severity="contrast"
                  :class="
                    eventData.requiresEventEndorsement ? end.facility : ''
                  "
                  :value="end.name"
                  class="h-8 min-h-2 flex items-center justify-center text-center whitespace-nowrap" />
              </div>
            </div>
          </template>
        </Column>
        <Column field="requests" header="Preferences">
          <template #body="{ data }">
            <Tag
              v-for="request of data.requests"
              :severity="request.includes('Any') ? 'warn' : 'info'"
              :value="request"
              :key="request"
              class="mx-1 my-1" />
          </template>
        </Column>
        <Column field="assignedPosition" header="Assigned Position(s)">
          <template #body="{ data }">
            {{ getAssignedPosition(data.cid) }}
          </template>
        </Column>
        <Column
          field="options"
          header="Options"
          bodyClass="text-right"
          headerClass="text-right">
          <template #body="{ data }">
            <span
              v-tooltip.top="'Delete Signup'"
              @click="loadDeleteSignup(data)">
              <Icon icon="heroicons:trash" class="text-red-500" />
            </span>
          </template>
        </Column>
      </DataTable>

      <div class="mt-10">
        <Divider />

        <DataTable
          :value="eventData.positions"
          size="small"
          :rowClass="getRowColor">
          <template #header
            ><span class="text-xl flex justify-center"
              >Assignments</span
            ></template
          >
          <template #empty>
            <p>
              There are no positions for this event. Add positions by
              <router-link :to="`/admin/events/${slug}`" class="underline"
                >editing</router-link
              >
              the event.
            </p>
          </template>
          <Column field="pos" header="Position" />
          <Column field="controller" header="Assigned Controller">
            <template #body="{ data }">
              <Select
                name="controller"
                v-model="data.takenBy"
                :options="signupData"
                optionLabel="name"
                optionValue="cid"
                filter
                :filterFields="['name', 'cid']"
                class="w-full"
                placeholder="Unassigned"
                @change="(e) => assignPosition(e.value, data)">
                <template #option="{ option }">
                  <span
                    :class="{
                      'text-amber-500': assignedCids.has(option.cid),
                    }"
                    >{{ option.name }}</span
                  >
                </template>
              </Select>
            </template>
          </Column>
        </DataTable>
      </div>
    </template>
    <template #footer>
      <div class="flex justify-between items-center">
        <span class="text-sm italic text-surface-500"
          >Position assignments are saved automatically.</span
        >
        <Button @click="sendEventVisible = true" severity="success">
          <Icon icon="mdi:discord" class="icon-with-text" />
          <span>Send Event</span>
        </Button>
      </div>
    </template>
  </Card>
  <Dialog
    modal
    dismissableMask
    class="w-1/2"
    v-model:visible="deleteSignupVisible"
    header="Delete Sign Up"
    @hide="closeDeleteSignup">
    <p>
      Confirm the deletion of <b>{{ deleteSignupData?.user.name }}</b>'s sign up
      for this event.
    </p>
    <template #footer>
      <Button
        severity="danger"
        label="Delete"
        @click="deleteSignup"
        :loading="isDeletingSignup" />
      <Button outlined label="Cancel" @click="closeDeleteSignup" />
    </template>
  </Dialog>

  <Dialog
    modal
    dismissableMask
    class="w-1/2"
    v-model:visible="manualSignupVisible"
    header="Manual Sign Up"
    @hide="closeManualSignup">
    <p>
      Select a controller to manually sign them up for this event. They must be
      on the roster or an ACE team member.
    </p>
    <div class="w-full flex justify-center">
      <FloatLabel variant="on" class="w-1/2">
        <Select
          name="controller"
          v-model="manualSignupData.cid"
          :options="controllers"
          optionLabel="name"
          optionValue="cid"
          filter
          :filterFields="['name', 'cid']"
          class="w-full" />
        <label for="controller">Controller</label>
      </FloatLabel>
    </div>
    <template #footer>
      <Button
        label="Sign Up"
        @click="saveManualSignup"
        :loading="isSavingManualSignup" />
      <Button outlined label="Cancel" @click="closeManualSignup" />
    </template>
  </Dialog>

  <Dialog
    modal
    dismissableMask
    v-model:visible="sendEventVisible"
    class="w-1/2"
    header="Confirm Send Event"
    @hide="sendEventVisible = false">
    <p>
      This will send <b>{{ eventData?.name }}</b> to the #event-announcements
      Discord channel.
    </p>
    <template #footer>
      <Button @click="sendEvent" label="Send!" :loading="isSendingEvent" />
      <Button outlined label="Cancel" @click="sendEventVisible = false" />
    </template>
  </Dialog>
</template>

<style lang="css" scoped>
:deep(.ctr) {
  background-color: var(--p-core-blue);
}

:deep(.app) {
  background-color: var(--p-sec-blue-300);
}

:deep(.twr) {
  background-color: var(--p-core-red);
}

:deep(.gnd) {
  background-color: var(--p-sec-red-300);
}
</style>
