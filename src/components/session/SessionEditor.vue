<script setup lang="ts">
import RichEditor from '@/components/RichEditor.vue';
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import type { IFeedbackController } from '@/services/feedback/feedback.types';
import type {
  ITrainingMilestone,
  ITrainingSession,
} from '@/services/training/training.types';
import { useUserStore } from '@/stores/user';
import { localToUTC, roundToNearest15Minutes, utcToLocal } from '@/utils/date';
import { compileUsersName } from '@/utils/text';
import { toastError } from '@/utils/toast';
import { Form, FormField } from '@primevue/forms';
import type { FormResolverOptions, FormSubmitEvent } from '@primevue/forms';
import { storeToRefs } from 'pinia';
import Button from 'primevue/button';
import DatePicker from 'primevue/datepicker';
import Fieldset from 'primevue/fieldset';
import FloatLabel from 'primevue/floatlabel';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import { ref } from 'vue';

const props = defineProps<{
  controllers: Array<IFeedbackController>;
  milestones: Array<ITrainingMilestone>;
  edit: ITrainingSession | null;
}>();
const emit = defineEmits(['finishSession']);

const userStore = useUserStore();
const { user } = storeToRefs(userStore);

const { isSubmitting, execute } = useAsyncSubmit();

const submitType = ref<'' | 'submit' | 'save'>('');

const initialValues = ref({
  studentCid: null as null | number,
  milestoneCode: '',
  startTime: utcToLocal(
    roundToNearest15Minutes(new Date(Date.now() - 60 * 60 * 1000)),
  ),
  endTime: utcToLocal(roundToNearest15Minutes(new Date())),
  position: '',
  movements: null as number | null,
  location: null as number | null,
  progress: null as number | null,
  ots: 0,
  studentNotes:
    '<p><strong>SESSION:</strong> SB File Name and Number</p><p><strong>SESSION SYNOPSIS:</strong> Brief summary of the scenario that was given to the student and competencies covered in the session</p><p><strong>POINTS OF IMPROVEMENT:</strong></p><p>- Weakness #1</p><p>- Weakness #2</p><p>- Weakness #3</p><p><strong>STRENGTHS:</strong></p><p>- Strength #1</p><p>- Strength #2</p><p>- Strength #3</p><p><strong>INSTRUCTOR RECOMMENDATION:</strong> Repeat or continue to session #</p>',
  insNotes: '',
});

if (props.edit) {
  initialValues.value = {
    studentCid: props.edit.studentCid,
    milestoneCode: props.edit.milestoneCode,
    startTime: utcToLocal(props.edit.startTime),
    endTime: utcToLocal(props.edit.endTime),
    position: props.edit.position,
    movements: props.edit.movements,
    location: props.edit.location,
    progress: props.edit.progress,
    ots: props.edit.ots,
    studentNotes: props.edit.studentNotes || '',
    insNotes: props.edit.insNotes || '',
  };
}

const locations = ref(['Classroom', 'Live Network', 'Sweatbox']);

const progressOptions = ref([
  { name: 'No Progress', value: 1 },
  { name: 'Little Progress', value: 2 },
  { name: 'Average Progress', value: 3 },
  { name: 'Great Progress', value: 4 },
  { name: 'Exceptional Progress', value: 5 },
]);

const otsOptions = ref(['No OTS', 'OTS Pass', 'OTS Fail', 'Recommend for OTS']);

const resolver = ({
  values,
}: FormResolverOptions & { values: Partial<ITrainingSession> }) => {
  const errors: Record<string, Array<{ message: string }>> = {};

  if (values.studentCid === undefined) {
    errors.studentCid = [{ message: 'Student is required.' }];
  }

  if (values.startTime === undefined) {
    errors.startTime = [{ message: 'Start Time is required.' }];
  }

  if (values.endTime === undefined) {
    errors.endTime = [{ message: 'End Time is required.' }];
  } else if (
    values.startTime &&
    new Date(values.startTime) > new Date(values.endTime)
  ) {
    errors.endTime = [{ message: 'End Time must be after Start Time.' }];
  }

  if (values.milestoneCode === undefined) {
    errors.milestoneCode = [{ message: 'Milestone is required.' }];
  }

  if (values.position === undefined) {
    errors.position = [{ message: 'Position is required.' }];
  } else if (
    !/^[A-Z]{3}_(FSS|CTR|APP|DEP|TWR|GND|DEL)$/.test(values.position)
  ) {
    errors.position = [{ message: 'Position is invalid. Ex: CHI_APP.' }];
  }

  if (values.movements === undefined || +values.movements < 0) {
    errors.movements = [{ message: 'Movements is required.' }];
  }

  if (
    values.location === undefined ||
    +values.location < 0 ||
    +values.location > 2
  ) {
    errors.location = [{ message: 'Location is required.' }];
  }

  if (
    values.progress === undefined ||
    +values.progress < 1 ||
    +values.progress > 5
  ) {
    errors.progress = [{ message: 'Progress is required.' }];
  }

  if (values.ots === undefined || +values.ots < 0 || +values.ots > 3) {
    errors.ots = [{ message: 'OTS is required.' }];
  }

  return {
    values,
    errors,
  };
};

const submitSession = async (event: FormSubmitEvent) => {
  if (!event.valid) {
    toastError(
      'Incomplete form!',
      'One or more required fields are incomplete.',
    );
    return;
  }

  if (submitType.value === '') {
    console.error('invalid submit type', submitType.value);
    return;
  }

  const { values } = event;
  const type = submitType.value;

  await execute(async () => {
    emit('finishSession', type, {
      student: values.studentCid || 0,
      milestone: values.milestoneCode,
      position: values.position,
      movements: values.movements || 0,
      progress: values.progress,
      ots: values.ots,
      location: values.location,
      startTime: localToUTC(values.startTime),
      endTime: localToUTC(values.endTime),
      studentNotes: values.studentNotes,
      insNotes: values.insNotes,
    });
  });
};

const maxEndTime = (startTime?: string | Date) => {
  if (!startTime) {
    return new Date();
  }

  const start = new Date(startTime);
  const maxDate = new Date(start.getTime() + 1000 * 60 * 60 * 10);

  const retval = roundToNearest15Minutes(maxDate);
  if (retval.getTime() > Date.now()) {
    return roundToNearest15Minutes(new Date());
  }

  return retval;
};
</script>

<template>
  <Form
    v-slot="$form"
    :initialValues="initialValues"
    :resolver
    @submit="submitSession">
    <div class="grid grid-cols-1 gap-5">
      <Fieldset legend="Participants">
        <div class="grid md:grid-cols-2 gap-5">
          <div v-if="edit" class="flex items-center">
            <span>
              <span class="font-semibold">Student:</span>
              {{ compileUsersName(edit.student) }} ({{ edit.student.cid }})
            </span>
          </div>
          <FormField v-else v-slot="$field" name="studentCid">
            <FloatLabel variant="on">
              <Select
                id="controller"
                :options="controllers"
                optionLabel="name"
                optionValue="cid"
                filter
                class="w-full h-10" />
              <label for="controller" class="required-field">Student</label>
            </FloatLabel>
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>
          <div class="flex items-center">
            <span>
              <span class="font-semibold">Instructor:</span>
              {{ compileUsersName(user!) }}
            </span>
          </div>
        </div>
      </Fieldset>

      <Fieldset legend="Session Details">
        <div class="grid md:grid-cols-2 gap-5">
          <FormField v-slot="$field" name="startTime">
            <FloatLabel variant="on">
              <DatePicker
                id="startTime"
                hourFormat="24"
                showTime
                :stepMinute="15"
                :maxDate="roundToNearest15Minutes(utcToLocal(new Date()))"
                :modelValue="initialValues.startTime"
                :disabled="edit !== null"
                class="w-full" />
              <label for="startTime" class="required-field"
                >Start Time (Zulu)</label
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

          <FormField v-slot="$field" name="endTime">
            <FloatLabel variant="on">
              <DatePicker
                id="endTime"
                hourFormat="24"
                :minDate="
                  $form.startTime?.value
                    ? new Date($form?.startTime.value)
                    : initialValues.startTime
                "
                :maxDate="utcToLocal(maxEndTime($form?.startTime?.value))"
                :stepMinute="15"
                showTime
                :modelValue="initialValues.endTime"
                :disabled="edit !== null"
                class="w-full" />
              <label for="endTime" class="required-field"
                >End Time (Zulu)</label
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

          <FormField v-slot="$field" name="milestoneCode">
            <FloatLabel variant="on">
              <Select
                id="milestoneCode"
                :options="milestones"
                optionLabel="name"
                optionValue="code"
                filter
                class="w-full h-10"
                :disabled="edit !== null" />
              <label for="milestoneCode" class="required-field"
                >Milestone</label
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

          <FormField v-slot="$field" name="position">
            <div class="">
              <FloatLabel variant="on">
                <InputText id="position" type="string" class="w-full" />
                <label for="position" class="required-field">Position</label>
              </FloatLabel>
              <Message
                v-if="$field?.invalid"
                severity="error"
                size="small"
                variant="simple"
                >{{ $field.error?.message }}</Message
              >
            </div>
          </FormField>

          <FormField v-slot="$field" name="movements">
            <div class="">
              <FloatLabel variant="on">
                <InputNumber id="movements" type="string" class="w-full" />
                <label for="movements" class="required-field"
                  ># of Movements</label
                >
              </FloatLabel>
              <Message
                v-if="$field?.invalid"
                severity="error"
                size="small"
                variant="simple"
                >{{ $field.error?.message }}</Message
              >
            </div>
          </FormField>

          <FormField v-slot="$field" name="location">
            <FloatLabel variant="on">
              <Select
                id="location"
                :options="locations"
                class="w-full h-10"
                :optionValue="(option) => locations.indexOf(option)" />
              <label for="location" class="required-field">Location</label>
            </FloatLabel>
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>

          <FormField v-slot="$field" name="progress">
            <FloatLabel variant="on">
              <Select
                id="progress"
                :options="progressOptions"
                class="w-full"
                optionValue="value"
                optionLabel="name" />
              <label for="progress" class="required-field">Progress</label>
            </FloatLabel>
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>

          <FormField v-slot="$field" name="ots">
            <FloatLabel variant="on">
              <Select
                id="ots"
                :options="otsOptions"
                class="w-full"
                :optionValue="(option) => otsOptions.indexOf(option)" />
              <label for="ots" class="required-field">OTS</label>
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
      </Fieldset>

      <Fieldset legend="Notes">
        <div class="grid grid-cols-1 gap-5">
          <FormField v-slot="$field" name="studentNotes">
            <label for="studentNotes" class="required-field"
              >Student Notes</label
            >
            <RichEditor
              :content="$field.value"
              @updateEditor="$form.studentNotes!.value = $event" />
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>

          <FormField v-slot="$field" name="insNotes">
            <FloatLabel variant="on">
              <Textarea
                id="insNotes"
                maxlength="5000"
                autoResize
                class="w-full" />
              <span
                class="char-counter"
                :class="{ 'text-red-500': $field?.value?.length === 5000 }"
                >{{ $field?.value?.length || 0 }}/5000</span
              >
              <label for="insNotes" class="">Instructor Notes (Optional)</label>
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
      </Fieldset>

      <Message
        severity="warn"
        v-if="$form?.ots?.value === 1 || $form?.ots?.value === 2">
        Due to the OTS Pass/Fail selection, this training session cannot be
        modified later after submission to VATUSA, and any modifications need to
        be requested via VATUSA3.
      </Message>

      <div class="grid md:grid-cols-2 gap-5">
        <Button
          type="submit"
          label="Save"
          severity="secondary"
          :disabled="!$form?.valid"
          v-tooltip.top="'Save session to edit later'"
          @click="submitType = 'save'"
          :loading="isSubmitting" />
        <Button
          type="submit"
          severity="success"
          label="Submit to VATUSA"
          :disabled="!$form?.valid"
          v-tooltip.top="'Submit session to VATUSA and make visible to student'"
          @click="submitType = 'submit'"
          :loading="isSubmitting" />
      </div>
    </div>
  </Form>
</template>

<style lang="css" scoped></style>
