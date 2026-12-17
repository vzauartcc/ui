<script setup lang="ts">
import { trainingService } from '@/services/training/training.service';
import type { ISoloEndorsement } from '@/services/training/training.types';
import { useUserStore } from '@/stores/user';
import { dateAsMMDD, localToUTC, utcToLocal } from '@/utils/date';
import { compileUsersName } from '@/utils/text';
import { toastSuccess } from '@/utils/toast';
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import { Icon } from '@iconify/vue';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import DatePicker from 'primevue/datepicker';
import Dialog from 'primevue/dialog';
import Fieldset from 'primevue/fieldset';
import FloatLabel from 'primevue/floatlabel';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const userStore = useUserStore();

const { isSubmitting: isSavingEdit, execute: executeSaveEdit } =
  useAsyncSubmit();
const { isSubmitting: isDeleting, execute: executeDelete } = useAsyncSubmit();

const props = withDefaults(
  defineProps<{
    endorsements: Array<ISoloEndorsement>;
    active?: boolean;
  }>(),
  { active: false },
);

const editVisible = ref(false);
const deleteVisible = ref(false);

const editVal = ref({
  _id: '',
  name: '',
  position: '',
  issuedAt: new Date(0),
  expires: new Date(0),
  newExpiration: new Date(1),
  acknowledgement: false,
  maxExpiration: new Date(1),
});
const deleteVal = ref<ISoloEndorsement | null>(null);

const loadDelete = (endorsement: ISoloEndorsement) => {
  deleteVal.value = endorsement;
  deleteVisible.value = true;
};

const loadEdit = (endorsement: ISoloEndorsement) => {
  editVal.value = {
    _id: endorsement._id,
    name: compileUsersName(endorsement.student),
    position: endorsement.position,
    issuedAt: utcToLocal(endorsement.createdAt),
    expires: utcToLocal(endorsement.expires),
    newExpiration: getMaxExpiration(endorsement.createdAt),
    maxExpiration: getMaxExpiration(endorsement.createdAt),
    acknowledgement: false,
  };

  editVisible.value = true;
};

const clearDelete = () => {
  deleteVisible.value = false;

  deleteVal.value = null;
};

const clearEdit = () => {
  editVisible.value = false;

  editVal.value = {
    _id: '',
    name: '',
    position: '',
    issuedAt: new Date(0),
    expires: new Date(0),
    newExpiration: new Date(1),
    acknowledgement: false,
    maxExpiration: new Date(1),
  };
};

const saveEdit = async () => {
  if (!editVal.value._id) {
    return;
  }

  const values = editVal.value;

  await executeSaveEdit(async () => {
    await trainingService.editSoloEndorsement(values._id, {
      expirationDate: localToUTC(values.newExpiration),
      confirmation: values.acknowledgement,
    });

    toastSuccess(
      'Solo Endorsement Updated!',
      `${values.name}'s solo endorsement has been updated.`,
    );
    clearEdit();
  });
};

const deleteEndorsement = async () => {
  if (!userStore.isInstructor) {
    return;
  }
  if (!deleteVal.value || !deleteVal.value._id) {
    return;
  }
  const endorsementId = deleteVal.value._id;

  await executeDelete(async () => {
    await trainingService.deleteSoloEndorsement(endorsementId);

    toastSuccess(
      'Solo Endorsement Revoked!',
      `Successfully revoked solo endorsement.`,
    );

    router.replace('/ins/solo');
  });
};

const getMaxExpiration = (issuedAt: string): Date => {
  const now = new Date(issuedAt);

  now.setDate(now.getDate() + 90);

  return now;
};
</script>

<template>
  <DataTable :value="props.endorsements" stripedRows size="small">
    <template #empty
      ><p>There are no solo endorsements to display.</p></template
    >

    <Column field="student" header="Controller">
      <template #body="{ data }">{{ compileUsersName(data.student) }}</template>
    </Column>
    <Column field="instructor" header="Instructor">
      <template #body="{ data }">
        <span v-if="data.instructor">{{
          compileUsersName(data.instructor)
        }}</span>
        <span v-else>Unknown</span>
      </template>
    </Column>
    <Column field="position" header="Position" />
    <Column field="expires" :header="`Expire${props.active ? 's' : 'd'} On`">
      <template #body="{ data }">
        {{ dateAsMMDD(data.expires) }}
      </template>
    </Column>
    <Column
      field="options"
      header="Options"
      v-if="props.active"
      headerClass="text-right"
      bodyClass="text-right">
      <template #body="{ data }">
        <span
          v-tooltip.top="'Edit Endorsement'"
          @click.prevent="loadEdit(data)">
          <Icon icon="heroicons:pencil" />
        </span>
        <span
          v-if="userStore.isInstructor"
          v-tooltip.top="'Revoke Endorsement'"
          @click.prevent="loadDelete(data)"
          class="text-red-500">
          <Icon icon="heroicons:trash" />
        </span>
      </template>
    </Column>
    <template #footer>
      <Button
        severity="success"
        label="New Solo Endorsement"
        @click="router.push('/ins/solo/new')"
        v-if="props.active" />
    </template>
  </DataTable>
  <Dialog
    v-model:visible="editVisible"
    modal
    dismissableMask
    class="w-1/2"
    header="Edit Solo Endorsement"
    @hide="clearEdit">
    <p>
      Solo endorsements may be extended up to <b>one time</b> with prior
      approval from VATUSA.
    </p>
    <p>
      Solo endorsements may not be extended beyond <b>90 days</b> from the date
      of issuance.
    </p>

    <div class="flex flex-col gap-5">
      <Fieldset legend="Endorsement">
        <div class="grid grid-cols-2 gap-x-5 gap-y-3">
          <div>
            <span class="font-semibold">Student Name:</span>
            {{ editVal.name }}
          </div>
          <div>
            <span class="font-semibold">Position:</span>
            {{ editVal.position }}
          </div>
          <div>
            <span class="font-semibold">Issued On:</span>
            {{ dateAsMMDD(editVal.issuedAt) }}
          </div>
          <div>
            <span class="font-semibold">Current Expiration:</span>
            {{ dateAsMMDD(editVal.expires) }}
          </div>
        </div>
      </Fieldset>

      <Fieldset legend="Extension">
        <div class="grid grid-cols-1 gap-5">
          <FloatLabel variant="on">
            <DatePicker
              v-model="editVal.newExpiration"
              :maxDate="editVal.maxExpiration"
              :minDate="editVal.expires"
              name="new" />
            <label for="new">New Expiration</label>
          </FloatLabel>

          <div class="flex flex-row gap-2">
            <Checkbox v-model="editVal.acknowledgement" binary />
            <span
              >I acknowledge that by submitting this extension, VATUSA has
              approved of this Solo Endorsement extension per VATUSA
              DP002.</span
            >
          </div>
        </div>
      </Fieldset>
    </div>
    <template #footer>
      <Button
        label="Save"
        @click="saveEdit"
        :disabled="!editVal.acknowledgement"
        :loading="isSavingEdit" />
      <Button outlined label="Cancel" @click="clearEdit" />
    </template>
  </Dialog>

  <Dialog
    v-model:visible="deleteVisible"
    modal
    dismissableMask
    class="w-1/2"
    header="Revoke Solo Endorsement"
    @hide="clearDelete">
    <p>
      Are you sure you want to revoke
      <b>{{ compileUsersName(deleteVal?.student) }}</b>'s solo endorsement to
      control <b>{{ deleteVal!.position }}</b>?
    </p>
    <template #footer>
      <Button
        label="Revoke"
        @click="deleteEndorsement"
        severity="danger"
        :loading="isDeleting" />
      <Button outlined label="Cancel" @click="clearDelete" />
    </template>
  </Dialog>
</template>

<style lang="css" scoped></style>
