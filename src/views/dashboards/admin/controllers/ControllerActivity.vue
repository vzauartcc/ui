<script setup lang="ts">
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import { controllerService } from '@/services/controller/controller.service';
import { statsService } from '@/services/stats/stats.service';
import type {
  IActivityResponse,
  IControllerActivity,
} from '@/services/stats/stats.types';
import { useUserStore } from '@/stores/user';
import { dateAsMMDD } from '@/utils/date';
import { capitalize, secToHHMM } from '@/utils/text';
import { ratingShort } from '@/utils/ratings';
import { useTitle } from '@/utils/title';
import { toastSuccess } from '@/utils/toast';
import { Icon } from '@iconify/vue';
import { FilterMatchMode } from '@primevue/core/api';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Checkbox from 'primevue/checkbox';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Dialog from 'primevue/dialog';
import FloatLabel from 'primevue/floatlabel';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import MultiSelect from 'primevue/multiselect';
import ProgressSpinner from 'primevue/progressspinner';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import { computed, onMounted, ref } from 'vue';

useTitle('Controller Activity');

const userStore = useUserStore();

const activityData = ref<IActivityResponse | null>(null);
const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  activeStatus: { value: null, matchMode: FilterMatchMode.IN },
  rating: { value: null, matchMode: FilterMatchMode.IN },
  visStatus: { value: null, matchMode: FilterMatchMode.EQUALS },
});

const activeFilterOptions = [
  { name: 'Active', value: 'active' },
  { name: 'Inactive', value: 'inactive' },
  { name: 'Exempt', value: 'exempt' },
];

const ratingFilterOptions = ratingShort.map((rating) => ({
  name: rating,
  value: rating,
}));

const visFilterOptions = [
  { name: 'Home', value: 'home' },
  { name: 'Visiting', value: 'visiting' },
];

const activityStatus = (controller: IControllerActivity): string => {
  if (controller.protected || controller.exempt) {
    return 'exempt';
  }
  return controller.tooLow ? 'inactive' : 'active';
};

interface IActivityRow extends IControllerActivity {
  activeStatus: string;
  visStatus: string;
}

const tableRows = computed<Array<IActivityRow>>(() => {
  if (!activityData.value) {
    return [];
  }

  return activityData.value.activity.map((controller) => ({
    ...controller,
    activeStatus: activityStatus(controller),
    visStatus: controller.vis ? 'visiting' : 'home',
  }));
});

onMounted(async () => {
  loadData();
});

const loadData = async (period?: number, year?: number) => {
  // Reload correct period and year after roster removal
  if (!period && activityData.value) {
    period = activityData.value.activityPeriod;
  }
  if (!year && activityData.value) {
    year = activityData.value.activityYear;
  }

  try {
    const data = await statsService.getActivity(period, year);

    activityData.value = data;
  } catch (error) {
    console.error('error getting controller activity', error);
  }
};

const decrementPeriod = () => {
  if (!activityData.value) {
    return;
  }

  if (activityData.value.activityPeriod === 1) {
    loadData(
      activityData.value.periodData.periodsInYear,
      activityData.value.activityYear - 1,
    );
    return;
  }

  loadData(
    activityData.value.activityPeriod - 1,
    activityData.value.activityYear,
  );
};

const incrementPeriod = () => {
  if (!activityData.value) {
    return;
  }

  if (
    activityData.value.activityPeriod ===
    activityData.value.periodData.periodsInYear
  ) {
    loadData(1, activityData.value.activityYear + 1);
    return;
  }

  loadData(
    activityData.value.activityPeriod + 1,
    activityData.value.activityYear,
  );
};

interface IDeleteData {
  controller: IControllerActivity;
  reason: string;
  confirmed: boolean;
}

const deleteData = ref<IDeleteData>({
  controller: {} as IControllerActivity,
  reason: '',
  confirmed: false,
});
const deleteVisible = ref(false);
const deleteController = (data: IControllerActivity) => {
  deleteData.value = {
    controller: data,
    reason:
      'vZAU 7210.3 5-1: Activity Requirement not met. Removed in good standing.',
    confirmed: false,
  };
  deleteVisible.value = true;
};
const closeDelete = () => {
  deleteVisible.value = false;
  deleteData.value = {
    controller: {} as IControllerActivity,
    reason: '',
    confirmed: false,
  };
};

const { isSubmitting, execute } = useAsyncSubmit();

const submitDelete = async () => {
  if (!deleteData.value.confirmed) {
    return;
  }
  const controllerCid = deleteData.value.controller.cid;
  const reason = deleteData.value.reason;
  const controllerName = deleteData.value.controller.name;

  await execute(async () => {
    await controllerService.removeController(controllerCid, reason);

    toastSuccess(
      'Controller Removed!',
      `${controllerName} has been removed from the roster.`,
    );

    closeDelete();

    loadData();
  });
};
</script>

<template>
  <ProgressSpinner v-if="!activityData" />
  <Card v-else>
    <template #title>Controller Activity Report</template>
    <template #content>
      <DataTable
        :value="tableRows"
        stripedRows
        size="small"
        :globalFilterFields="['name', 'cid', 'oi']"
        filterDisplay="menu"
        v-model:filters="filters">
        <template #header>
          <div class="flex justify-end">
            <FloatLabel variant="over">
              <IconField>
                <InputIcon>
                  <Icon class="no-pointer" icon="heroicons:magnifying-glass" />
                </InputIcon>
                <InputText
                  v-model="filters['global'].value"
                  id="globalSearch"
                  placeholder="Search . . ." />
                <InputIcon
                  v-if="filters['global'].value"
                  @click="filters['global'].value = null"
                  class="pointer-events-auto absolute right-3 z-10">
                  <Icon icon="heroicons:x-mark" class="icon-with-text" />
                </InputIcon>
                <label for="globalSearch"
                  >Search by Name, CID, or Operating Initials</label
                >
              </IconField>
            </FloatLabel>
          </div>
          <div class="flex items-center justify-between mt-5">
            <span
              >Showing activity for
              <b
                >{{ capitalize(activityData.periodData.unit[0]!)
                }}{{ activityData.activityPeriod }}
                {{ activityData.activityYear }}</b
              >.</span
            >
            <div class="flex gap-5">
              <Button
                label="Previous Period"
                severity="danger"
                @click="decrementPeriod" />
              <Button
                label="Next Period"
                severity="success"
                @click="incrementPeriod"
                :disabled="
                  activityData.activityPeriod ===
                    activityData.periodData.currentPeriod &&
                  activityData.activityYear === new Date().getFullYear()
                " />
            </div>
          </div>
        </template>
        <template #empty>
          <p>There is no activity data at this time.</p>
        </template>
        <Column
          field="activeStatus"
          header="Active?"
          sortable
          :showFilterMatchModes="false">
          <template #filter="{ filterModel }">
            <MultiSelect
              v-model="filterModel.value"
              :options="activeFilterOptions"
              optionLabel="name"
              optionValue="value"
              placeholder="Select Status"
              :maxSelectedLabels="2"
              display="chip" />
          </template>
          <template #body="{ data }">
            <span
              class="text-primary"
              v-if="data.protected || data.exempt"
              v-tooltip.top="
                data.protected
                  ? data.absence.length > 0
                    ? 'Exempt - LOA'
                    : 'Exempt - Staff'
                  : 'Exempt - OBS Promoted/Joined Roster'
              ">
              <Icon class="no-pointer icon-with-text" icon="heroicons:minus" />
            </span>
            <span
              class="text-red-500"
              v-else-if="data.tooLow === true"
              v-tooltip.top="'Does not meet Activity Requirements'">
              <Icon class="no-pointer icon-with-text" icon="heroicons:x-mark" />
            </span>
            <span
              class="text-green-500"
              v-else
              v-tooltip.top="'Activity Requirements Met'">
              <Icon class="no-pointer icon-with-text" icon="heroicons:check" />
            </span>
          </template>
        </Column>
        <Column field="name" header="Controller" sortable>
          <template #body="{ data }">
            <router-link :to="`/controllers/${data.cid}`">
              {{ data.name }}
            </router-link>
          </template>
        </Column>
        <Column
          field="visStatus"
          header=""
          bodyClass="w-min"
          class="w-min"
          sortable
          :showFilterMatchModes="false">
          <template #filter="{ filterModel }">
            <Select
              v-model="filterModel.value"
              :options="visFilterOptions"
              optionLabel="name"
              optionValue="value"
              placeholder="Select Type" />
          </template>
          <template #body="{ data }">
            <span
              class="inline-flex"
              v-tooltip.top="
                data.vis ? 'Visiting Controller' : 'Home Controller'
              ">
              <Icon
                class="no-pointer"
                :icon="data.vis ? 'heroicons:briefcase' : 'heroicons:home'" />
            </span>
          </template>
        </Column>
        <Column
          field="rating"
          filterField="ratingShort"
          header="Rating"
          sortable
          :showFilterMatchModes="false">
          <template #filter="{ filterModel }">
            <MultiSelect
              v-model="filterModel.value"
              :options="ratingFilterOptions"
              optionLabel="name"
              optionValue="value"
              placeholder="Select Rating"
              :maxSelectedLabels="3"
              display="chip"
              filter />
          </template>
          <template #body="{ data }">
            {{ data.ratingShort }}
          </template>
        </Column>
        <Column field="totalTime" header="Time" sortable>
          <template #body="{ data }">
            <span v-if="data.rating > 1">
              {{ secToHHMM(data.totalTime) }}
            </span>
          </template>
        </Column>
        <Column field="obsTime" header="OBS Time" sortable>
          <template #body="{ data }">
            <span v-if="data.rating < 2">
              {{ secToHHMM(data.obsTime) }}
            </span>
          </template>
        </Column>
        <Column field="joinDate" header="Join Date" sortable>
          <template #body="{ data }">
            {{ dateAsMMDD(data.joinDate) }}
          </template>
        </Column>
        <Column
          field="options"
          header="Options"
          v-if="userStore.isManagement"
          headerClass="text-right"
          bodyClass="text-right">
          <template #body="{ data }">
            <span
              class="text-red-500"
              @click="deleteController(data)"
              v-tooltip.top="'Remove Controller'">
              <Icon icon="heroicons:trash" />
            </span>
          </template>
        </Column>
      </DataTable>
    </template>
  </Card>

  <Dialog
    class="w-1/2"
    header="Remove Controller?"
    modal
    dismissableMask
    v-model:visible="deleteVisible"
    @hide="closeDelete">
    <div class="grid grid-cols-1 gap-5">
      <p>
        This will remove
        <b
          >{{ deleteData?.controller.name }} ({{
            deleteData?.controller.cid
          }})</b
        >
        from the vZAU roster. Please provide a reason below.
      </p>
      <Textarea v-model="deleteData.reason" class="w-full" />
      <div class="flex gap-3">
        <Checkbox binary v-model="deleteData.confirmed" />
        <span>Confirm roster removal.</span>
      </div>
    </div>

    <template #footer>
      <Button
        severity="danger"
        label="Remove"
        :disabled="!deleteData.confirmed"
        @click="submitDelete"
        :loading="isSubmitting" />
      <Button outlined label="Cancel" @click="closeDelete" />
    </template>
  </Dialog>
</template>

<style lang="css" scoped></style>
