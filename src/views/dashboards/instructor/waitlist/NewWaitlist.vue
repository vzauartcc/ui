<script setup lang="ts">
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import { feedbackService } from '@/services/feedback/feedback.service';
import type { IFeedbackController } from '@/services/feedback/feedback.types';
import { trainingService } from '@/services/training/training.service';
import type {
  IInstructor,
  ITrainingMilestone,
} from '@/services/training/training.types';
import { compileUsersName } from '@/utils/text';
import { useTitle } from '@/utils/title';
import { toastSuccess } from '@/utils/toast';
import { Form, FormField } from '@primevue/forms';
import type { FormResolverOptions, FormSubmitEvent } from '@primevue/forms';
import Button from 'primevue/button';
import Card from 'primevue/card';
import FloatLabel from 'primevue/floatlabel';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import MultiSelect from 'primevue/multiselect';
import ProgressSpinner from 'primevue/progressspinner';
import Select from 'primevue/select';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

useTitle('Create Waitlist Signup');

const router = useRouter();
const { isSubmitting, execute } = useAsyncSubmit();
const controllers = ref<Array<IFeedbackController> | null>(null);
const endorsements = ref<Array<ITrainingMilestone> | null>(null);
const instructors = ref<Array<IInstructor> | null>(null);

const availability = ref([
  'Weekday Mornings',
  'Weekday Afternoons',
  'Weekday Nights',
  'Weekend Mornings',
  'Weekend Afternoons',
  'Weekend Nights',
]);

onMounted(async () => {
  try {
    const data = await feedbackService.getControllerList();

    controllers.value = data;
  } catch (error) {
    console.error('error getting controllers', error);
  }

  try {
    const data = await trainingService.getMilestones();

    endorsements.value = data.milestones
      .filter((m) => m.type === 'waitlist')
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    console.error('error getting certifications', error);
  }

  try {
    const data = await trainingService.getInstructors();

    instructors.value = [
      {
        _id: '',
        cid: -1,
        fname: 'Unassigned',
        lname: '',
        name: 'Unassigned',
      },
      ...data,
    ];
  } catch (error) {
    console.error('error getting instructors', error);
  }
});

const resolver = ({ values }: FormResolverOptions) => {
  const errors: Record<string, Array<{ message: string }>> = {};

  if (!values.controller) {
    errors.controller = [{ message: 'Student is required' }];
  }

  if (!values.instructor) {
    errors.instructor = [{ message: 'Instructor is required' }];
  }

  if (!values.endorsement) {
    errors.endorsement = [{ message: 'Milestone is required.' }];
  }

  if (!values.availability) {
    errors.availability = [{ message: 'Availability is required' }];
  }

  return {
    values,
    errors,
  };
};

const saveForm = async (event: FormSubmitEvent) => {
  if (!event.valid) {
    return;
  }

  const { values } = event;

  await execute(async () => {
    await trainingService.createWaitlistEntryManual({
      student: values.controller.cid,
      instructor: values.instructor,
      certification: values.endorsement,
      availability: values.availability,
      notes: values.notes,
    });

    toastSuccess(
      'Waitlist Entry Added!',
      `${values.controller.name} has been added to the waitlist.`,
    );

    router.push('/ins/waitlist');
  });
};
</script>

<template>
  <ProgressSpinner v-if="!controllers || !instructors || !endorsements" />
  <Card v-else>
    <template #title>Add Waitlist Entry</template>
    <template #content>
      <Form v-slot="$form" :resolver @submit="saveForm">
        <div class="grid grid-cols-1 gap-2">
          <div class="grid md:grid-cols-2 gap-5">
            <FormField v-slot="$field" name="controller">
              <FloatLabel variant="on">
                <Select
                  id="controller"
                  :options="controllers"
                  optionLabel="name"
                  filter
                  class="w-full h-10">
                  <template #value="slotProps">
                    <template v-if="slotProps.value">
                      {{ compileUsersName(slotProps.value) }}
                    </template>
                    <template v-else>
                      {{ slotProps.placeholder }}
                    </template>
                  </template>
                  <template #option="{ option }">
                    {{ compileUsersName(option) }}</template
                  >
                </Select>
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

            <FormField v-slot="$field" name="instructor">
              <FloatLabel variant="on">
                <Select
                  id="instructor"
                  :options="instructors"
                  optionLabel="name"
                  optionValue="cid"
                  class="w-full" />
                <label for="instructor" class="required-field"
                  >Assigned Instructor</label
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

            <FormField v-slot="$field" name="endorsement">
              <FloatLabel variant="on">
                <Select
                  id="endorsement"
                  :options="endorsements"
                  optionLabel="name"
                  optionValue="code"
                  class="w-full" />
                <label for="endorsement" class="required-field"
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

            <FormField v-slot="$field" name="availability">
              <FloatLabel variant="on">
                <MultiSelect
                  id="availability"
                  :options="availability"
                  class="w-full" />
                <label for="availability" class="required-field"
                  >Availability</label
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

            <FormField v-slot="$field" name="notes" class="col-span-2">
              <FloatLabel variant="on">
                <InputText type="text" id="notes" class="w-full" />
                <label for="notes">Notes (Optional)</label>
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

          <Button
            type="submit"
            label="Create Waitlist Signup"
            :disabled="
              !$form?.valid ||
              $form?.controller?.pristine ||
              $form?.certCode?.pristine ||
              $form.availability?.pristine
            "
            :loading="isSubmitting" />
        </div>
      </Form>
    </template>
  </Card>
</template>

<style lang="css" scoped></style>
