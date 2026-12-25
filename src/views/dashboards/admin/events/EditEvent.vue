<script setup lang="ts">
import SingleFileUpload from '@/components/admin/SingleFileUpload.vue';
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import { eventService } from '@/services/events/events.service';
import type { IEvent, IPosition } from '@/services/events/events.types';
import { s3Service } from '@/services/s3.service';
import { localToUTC, roundToNearest15Minutes, utcToLocal } from '@/utils/date';
import { useTitle } from '@/utils/title';
import { toastError, toastSuccess } from '@/utils/toast';
import { Icon } from '@iconify/vue';
import { Form, FormField } from '@primevue/forms';
import type {
  FormInstance,
  FormResolverOptions,
  FormSubmitEvent,
} from '@primevue/forms';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Checkbox from 'primevue/checkbox';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import DatePicker from 'primevue/datepicker';
import FloatLabel from 'primevue/floatlabel';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import ProgressSpinner from 'primevue/progressspinner';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import { nextTick, onMounted, ref, useTemplateRef } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const slug = Array.isArray(route.params.slug)
  ? route.params.slug[0]
  : route.params.slug;

const router = useRouter();
const { isSubmitting, execute } = useAsyncSubmit();

const eventData = ref<IEvent | null>(null);
const fileData = ref<File | null>(null);
const initialValues = ref<Partial<IEvent>>({
  name: '',
  description: '',
  eventStart: '',
  eventEnd: '',
  positions: [],
  requiresEventEndorsement: false,
});
const formRef = useTemplateRef<FormInstance>('formRef');

onMounted(async () => {
  if (!slug) {
    return;
  }

  if (slug === 'new') {
    useTitle('Create Event');
    eventData.value = {} as IEvent;

    return;
  }

  try {
    useTitle('Edit Event');
    const data = await eventService.getEvent(slug);

    initialValues.value = data;
    initialValues.value.eventStart = utcToLocal(
      roundToNearest15Minutes(data.eventStart),
    );
    initialValues.value.eventEnd = utcToLocal(
      roundToNearest15Minutes(data.eventEnd),
    );
    eventData.value = data;
  } catch (error) {
    console.error('error getting event', error);
  }
});

const resolver = ({ values }: FormResolverOptions) => {
  const errors: Record<string, Array<{ message: string }>> = {};

  if (!values.name) {
    errors.name = [{ message: 'Name is required' }];
  }

  if (
    !values.description ||
    (values.description && values.description.length > 5000)
  ) {
    errors.description = [
      { message: 'Description must be less than 5000 characters.' },
    ];
  }

  if (!values.eventStart) {
    errors.eventStart = [{ message: 'Event Start is required.' }];
  }

  if (!values.eventEnd) {
    errors.eventEnd = [{ message: 'Event End is required.' }];
  } else if (
    values.eventStart &&
    new Date(values.eventStart) > new Date(values.eventEnd)
  ) {
    errors.eventStart = [{ message: 'Event Start must be before Event End.' }];
  }

  return {
    values,
    errors,
  };
};

const currentPositions = (): Array<IPosition> =>
  (formRef.value?.states.positions?.value as Array<IPosition> | undefined) ??
  [];

const deletePosition = (index: number) => {
  if (!formRef.value) {
    return;
  }

  const remaining = [...currentPositions()];

  remaining.splice(index, 1);

  formRef.value.setFieldValue('positions', remaining);
};

const positionInput = useTemplateRef<
  InstanceType<typeof InputText> & ComponentPublicInstance
>('positionInput');
type PositionPreset = {
  name: string;
  positions: Array<string>;
};

const positionPresets: Array<PositionPreset> = [
  {
    name: 'Small C90 Event',
    positions: [
      'CHI_35_CTR',
      'CHI_89_CTR',
      'CHI_Z_APP',
      'CHI_S_APP',
      'ORD_S_TWR',
      'ORD_I_GND',
      'MDW_TWR',
      'MDW_GND',
    ],
  },
  {
    name: 'FNO',
    positions: [
      'CHI_35_CTR',
      'CHI_89_CTR',
      'CHI_25_CTR',
      'CHI_60_CTR',
      'CHI_75_CTR',
      'CHI_52_CTR',
      'CHI_46_CTR',
      'CHI_Z_APP',
      'CHI_F_APP',
      'CHI_W_APP',
      'CHI_X_APP',
      'CHI_Y_APP',
      'CHI_J_APP',
      'CHI_S_APP',
      'CHI_B_DEP',
      'SBN_N_APP',
      'MKE_E_APP',
      'ORD_N_TWR',
      'ORD_C_TWR',
      'ORD_S_TWR',
      'MDW_TWR',
      'MKE_TWR',
      'ORD_I_GND',
      'ORD_O_GND',
      'ORD_E_DEL',
      'MDW_GND',
    ],
  },
  {
    name: 'TRACON Tuesdays',
    positions: [
      'CHI_35_CTR',
      'CHI_89_CTR',
      'CHI_Z_APP',
      'MKE_E_APP',
      'RFD_E_APP',
      'ORD_S_TWR',
      'MDW_TWR',
      'MKE_TWR',
    ],
  },
];

const selectedPreset = ref<PositionPreset | null>(null);

const applyPositionPreset = () => {
  if (!formRef.value || !selectedPreset.value) {
    return;
  }

  formRef.value.setFieldValue(
    'positions',
    selectedPreset.value.positions.map((pos) => ({ pos }) as IPosition),
  );
};

const addPositionData = ref('');
const addPosition = async () => {
  if (!formRef.value) {
    return;
  }

  if (
    currentPositions()
      .map((p) => p.pos)
      .includes(addPositionData.value)
  ) {
    toastError(
      'Position Already Exists!',
      addPositionData.value + ' is already added for this event.',
    );
    return;
  }

  formRef.value.states.positions?.value.push({ pos: addPositionData.value });

  addPositionData.value = '';

  // Focus trap the InputText element for quick position adding.
  await nextTick();
  if (positionInput.value) {
    const inputElement = positionInput.value.$el;
    if (inputElement) {
      inputElement.focus();
    }
  }
};

const onSubmit = async (event: FormSubmitEvent) => {
  if (!event.valid) {
    return;
  }

  const { values } = event;

  await execute(async () => {
    const currentEvent = eventData.value;

    if (currentEvent?._id) {
      const positions = values.positions.map((p: IPosition) => p.pos);

      const data = await eventService.editEvent(
        currentEvent.url,
        values.name,
        localToUTC(values.eventStart),
        localToUTC(values.eventEnd),
        values.description,
        positions,
        fileData.value,
        values.requiresEventEndorsement,
      );

      if (data.url !== '') {
        await uploadBanner(data.url);

        await eventService.updateBanner(data.eventId);
      }
    } else {
      const banner = fileData.value;

      if (!banner) {
        toastError('Banner Required!', 'Please select a banner image.');
        return;
      }

      const data = await eventService.createEvent(
        values.name,
        localToUTC(values.eventStart),
        localToUTC(values.eventEnd),
        values.description,
        banner,
        values.requiresEventEndorsement,
      );

      if (data.url !== '') {
        await uploadBanner(data.url);

        await eventService.updateBanner(data.eventId);
      }
    }

    toastSuccess('Event Updated!', 'The event has been successfully updated.');
    router.push('/admin/events');
  });

  uploadProgress.value = -1;
};

const uploadProgress = ref(-1);
const uploadBanner = async (url: string) => {
  const banner = fileData.value;

  if (!banner) {
    return;
  }

  try {
    uploadProgress.value = 0;

    await s3Service.upload(
      url,
      banner,
      banner.type,
      (percent) => (uploadProgress.value = percent),
    );

    await new Promise((resolve) => {
      setTimeout(resolve, 1000);
    });
  } catch (error) {
    console.error('error uploading to s3', error);
    toastError('Error uploading!', 'An error occurred uploading the file.');
    throw error;
  }
};

const minEndTime = (startTime?: string | Date) => {
  if (!startTime) {
    return new Date();
  }

  const start = new Date(startTime);
  const minDate = new Date(start.getTime() + 1000 * 60 * 60 * 2);

  return roundToNearest15Minutes(minDate);
};
</script>

<template>
  <ProgressSpinner v-if="!eventData" />
  <Card v-else>
    <template #title>{{ eventData.url ? 'Edit' : 'Create' }} Event</template>
    <template #content>
      <Form
        v-slot="$form"
        :initialValues
        :resolver
        @submit="onSubmit"
        ref="formRef">
        <div class="grid grid-cols-1 gap-5">
          <FormField v-slot="$field" name="name">
            <FloatLabel variant="on">
              <InputText id="name" class="w-full" />
              <label for="name" class="required-field">Name</label>
            </FloatLabel>
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>

          <div class="grid grid-cols-2 gap-5">
            <FormField v-slot="$field" name="eventStart">
              <FloatLabel variant="on">
                <DatePicker
                  id="eventStart"
                  showTime
                  class="w-full"
                  hourFormat="24"
                  :modelValue="initialValues.eventStart as Date" />
                <label for="eventStart" class="required-field"
                  >Event Start Time (Zulu)</label
                >
              </FloatLabel>
              <Message
                v-if="$field?.invalid"
                severity="error"
                size="small"
                variant="simple"
                >{{ $field.error?.message }}</Message
              >
            </FormField>

            <FormField v-slot="$field" name="eventEnd">
              <FloatLabel variant="on">
                <DatePicker
                  id="eventEnd"
                  showTime
                  hourFormat="24"
                  class="w-full"
                  :modelValue="initialValues.eventEnd as Date"
                  :minDate="
                    $form.eventStart?.value
                      ? minEndTime($form.eventStart.value)
                      : undefined
                  "
                  :stepMinute="15" />
                <label for="eventEnd" class="required-field"
                  >Event End Time (Zulu)</label
                >
              </FloatLabel>
              <Message
                v-if="$field?.invalid"
                severity="error"
                size="small"
                variant="simple"
                >{{ $field.error?.message }}</Message
              >
            </FormField>
          </div>

          <FormField v-slot="$field" name="description">
            <FloatLabel variant="on">
              <Textarea id="description" class="w-full" />
              <label for="name" class="required-field">Description</label>
            </FloatLabel>
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>

          <FormField name="requiresEventEndorsement">
            <div class="flex gap-2.5 items-center">
              <Checkbox binary id="requiresEventEndorsement" />
              <span>Event Endorsement required for one or more positions.</span>
            </div>
          </FormField>

          <SingleFileUpload
            v-model="fileData"
            :fileName="eventData.bannerUrl"
            :maxFileSize="5 * 1024 * 1024" />
        </div>

        <Card class="my-2" v-if="eventData._id">
          <template #title>Positions</template>
          <template #content>
            <FormField v-slot="$field" name="positions">
              <div v-if="!$field.value?.length" class="mb-3">
                <FloatLabel variant="on">
                  <Select
                    id="positionPreset"
                    v-model="selectedPreset"
                    :options="positionPresets"
                    optionLabel="name"
                    class="w-full"
                    @change="applyPositionPreset" />
                  <label for="positionPreset">Position Preset</label>
                </FloatLabel>
              </div>
              <DataTable :value="$field.value" stripedRows size="small">
                <Column field="pos" header="Position" />
                <Column
                  field="options"
                  header="Options"
                  bodyClass="text-right"
                  headerClass="text-right">
                  <template #body="{ index }">
                    <span v-tooltip.top="'Delete Position'">
                      <Icon
                        icon="heroicons:trash"
                        class="text-red-500"
                        @click="deletePosition(index)" />
                    </span>
                  </template>
                </Column>
              </DataTable>
            </FormField>
          </template>
          <template #footer>
            <div class="flex items-center gap-2.5">
              <InputText
                ref="positionInput"
                id="addPosition"
                v-model="addPositionData"
                placeholder="CHI_35_CTR"
                @keydown.enter.prevent="addPosition" />
              <Button
                v-tooltip.top="'Add Position'"
                type="button"
                @click="addPosition">
                <Icon icon="heroicons:plus" />
              </Button>
            </div>
          </template>
        </Card>

        <div class="flex justify-end mt-5">
          <Button
            type="submit"
            :label="slug ? 'Save!' : 'Create!'"
            :loading="isSubmitting" />
        </div>
      </Form>
    </template>
  </Card>
</template>

<style lang="css" scoped></style>
