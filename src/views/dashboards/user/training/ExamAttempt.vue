<script setup lang="ts">
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import { examService } from '@/services/exam/exam.service';
import type { IExamAttempt } from '@/services/exam/exam.types';
import { useUserStore } from '@/stores/user';
import { useTitle } from '@/utils/title';
import { toastSuccess } from '@/utils/toast';
import { Icon } from '@iconify/vue';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Checkbox from 'primevue/checkbox';
import Divider from 'primevue/divider';
import ProgressSpinner from 'primevue/progressspinner';
import RadioButton from 'primevue/radiobutton';
import Step from 'primevue/step';
import StepList from 'primevue/steplist';
import StepPanel from 'primevue/steppanel';
import StepPanels from 'primevue/steppanels';
import Stepper from 'primevue/stepper';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

useTitle('Take Exam');

const attempt = ref<IExamAttempt | null>(null);
const activeQuestion = ref(1);

const userStore = useUserStore();

const router = useRouter();

const route = useRoute();
const attemptId = Array.isArray(route.params.id)
  ? route.params.id[0]
  : route.params.id;

onMounted(async () => {
  if (!attemptId) {
    return;
  }

  try {
    const data = await examService.getExamAttempt(attemptId);

    if (
      // Trying to access another student's exam
      (!userStore.isSelf(data.student) && !userStore.isTrainingStaff) ||
      // Trying to access a completed exam as a student
      (!userStore.isTrainingStaff && data.isComplete)
    ) {
      console.error('attempted to access an invalid exam id');
      router.push('/dash/training/exams');
      return;
    }

    attempt.value = data;

    const firstQuestion = data.questionOrder.at(0);

    if (data.status === 'not_started' && firstQuestion) {
      // Force exam to enter in_progress state.
      await examService.saveAnswer(attempt.value._id, firstQuestion._id, [], 0);
    }

    const firstResponse = data.responses.find(
      (r) => r.questionId === firstQuestion?._id,
    );

    selectedOptions.value = firstResponse
      ? [...firstResponse.selectedOptions]
      : [];
  } catch (error) {
    console.error('error getting exam attempt', error);
  }
});

// After a question is saved, make sure the correct selected options
// from the API are selected.
watch(
  () => attempt.value?.responses,
  (newResponses) => {
    if (!newResponses) {
      return;
    }

    const currentQuestion = attempt.value?.questionOrder.at(
      activeQuestion.value - 1,
    );

    const res = newResponses.find((r) => currentQuestion?._id === r.questionId);
    if (!res) {
      return;
    }

    selectedOptions.value = [...res.selectedOptions];
  },
  {
    deep: true,
  },
);

const selectedOptions = ref<Array<string>>([]);
const isSaving = ref(false);
const startTime = ref(Date.now());

const { isSubmitting, execute } = useAsyncSubmit();

const saveAnswer = async (
  questionOrder: number,
  answers: Array<string>,
  timeSpent: number,
) => {
  if (!attempt.value) {
    return;
  }

  try {
    const question = attempt.value.questionOrder[questionOrder - 1];
    if (!question) {
      return;
    }

    const selectedOptionsPayload = answers.filter((a) => a.trim() !== '');

    const savedResponse = attempt.value.responses.find(
      (r) => r.questionId === question._id,
    );

    if (selectedOptionsPayload.length === 0 && !savedResponse) {
      return;
    }

    if (
      savedResponse &&
      selectedOptionsPayload.length === savedResponse.selectedOptions.length &&
      selectedOptionsPayload.every((o) =>
        savedResponse.selectedOptions.includes(o),
      )
    ) {
      return;
    }

    isSaving.value = true;
    await examService.saveAnswer(
      attempt.value._id,
      question._id,
      answers,
      timeSpent,
    );

    const payload = {
      questionId: question._id,
      selectedOptions: selectedOptionsPayload,
      timeSpent,
    };

    const index = attempt.value.responses.findIndex(
      (r) => r.questionId === question._id,
    );
    const next = [...attempt.value.responses];

    const existing = next[index];

    if (existing) {
      next[index] = { ...existing, ...payload };
    } else {
      // isCorrect is only known after the exam is submitted.
      next.push({ ...payload, isCorrect: false, question });
    }

    attempt.value.responses = next;
  } catch (error) {
    console.error('error saving answer', error);
  } finally {
    isSaving.value = false;
  }
};

const handleStepChange = async (requestedStep: number) => {
  if (requestedStep === activeQuestion.value) {
    return;
  }

  await saveAnswer(
    activeQuestion.value,
    selectedOptions.value,
    Date.now() - startTime.value,
  );

  const requestedQuestion = attempt.value?.questionOrder.at(requestedStep - 1);

  const response = attempt.value?.responses.find(
    (r) => requestedQuestion?._id === r.questionId,
  );

  selectedOptions.value = response ? [...response.selectedOptions] : [];

  activeQuestion.value = requestedStep;
  startTime.value = Date.now();
};

const allQuestionsAnswered = computed(() => {
  if (!attempt.value) {
    return false;
  }

  const { responses, questionOrder } = attempt.value;

  const notAnswered = questionOrder.filter(
    (q) =>
      !responses.some(
        (r) => r.questionId === q._id && r.selectedOptions.length > 0,
      ),
  );

  const activeQuestionId = questionOrder.at(activeQuestion.value - 1)?._id;

  return (
    notAnswered.length === 0 ||
    (notAnswered.length === 1 && activeQuestionId === notAnswered[0]?._id)
  );
});

const submitExam = async () => {
  if (!attempt.value) {
    return;
  }

  if (!allQuestionsAnswered.value) {
    alert('Some questions are missing!');
    return;
  }

  await execute(async () => {
    // Force save the current question.
    await saveAnswer(
      activeQuestion.value,
      selectedOptions.value,
      Date.now() - startTime.value,
    );

    if (!attempt.value) {
      return;
    }
    const attemptId = attempt.value._id;

    await examService.submitExam(attemptId);
    router.push('/dash/training/exams');
    toastSuccess('Exam Submitted!', 'Your exam attempt has been recorded.');
  });
};

const questionIsAnswered = (id: number) => {
  if (!attempt.value) {
    return false;
  }

  const question = attempt.value.questionOrder[id];
  if (!question) {
    return false;
  }

  const response = attempt.value.responses.find(
    (r) => r.questionId === question._id,
  );
  if (!response) {
    return false;
  }

  return response.selectedOptions.length > 0;
};
</script>

<template>
  <ProgressSpinner v-if="!attempt" />
  <Card v-else>
    <template #title>
      {{ attempt.exam.title }}
    </template>
    <template #content>
      <Stepper :value="activeQuestion" @update:value="handleStepChange">
        <StepList :pt="{ root: { class: 'flex-wrap justify-start gap-y-4' } }">
          <Step
            v-for="(_, idx) of attempt.questionOrder"
            :key="idx"
            asChild
            v-slot="{ activateCallback, value, a11yAttrs }"
            :value="idx + 1">
            <div class="flex items-center gap-2 mx-2" v-bind="a11yAttrs.root">
              <button
                class="bg-transparent border-0 inline-flex flex-col gap-2 mt-2 cursor-pointer"
                @click="activateCallback"
                v-bind="a11yAttrs.header">
                <Icon
                  v-if="questionIsAnswered(idx)"
                  icon="heroicons:check-circle-solid"
                  class="text-green-500 rounded-full border-2 w-8 h-8 inline-flex items-center justify-center no-mt"
                  :class="value === activeQuestion ? 'border-primary' : ''" />
                <span
                  v-else
                  class="rounded-full border-2 w-8 h-8 inline-flex items-center justify-center"
                  :class="
                    value === activeQuestion
                      ? 'border-primary bg-primary text-primary-contrast'
                      : ''
                  ">
                  {{ value }}
                </span>
              </button>
              <Divider
                v-if="idx < attempt.questionOrder.length - 1"
                class="mt-6" />
            </div>
            <!-- OLD BELOW -->
            <!-- <span class="flex items-center justify-center gap-1"> -->
            <!--   <Icon -->
            <!--     class="text-green-500 text-3xl" -->
            <!--     icon="heroicons:check-circle-16-solid" -->
            <!--     v-if="questionIsAnswered(idx)" /> -->
            <!--   <span v-else>{{ idx + 1 }}</span> -->
            <!-- </span> -->
          </Step>
        </StepList>
        <StepPanels>
          <StepPanel
            v-for="(question, idx) of attempt.questionOrder"
            :key="question._id"
            :value="idx + 1"
            ref="questionRef">
            <Card>
              <template #title
                ><span class="whitespace-pre-line break-words"
                  ><b>{{ idx + 1 }}</b>. {{ question.text }}</span
                ></template
              >
              <template #content>
                <div
                  v-for="option of question.options"
                  :key="option._id"
                  class="my-2">
                  <RadioButton
                    variant="outlined"
                    v-model="selectedOptions[0]"
                    :inputId="option._id"
                    name="dynamic"
                    :value="option._id"
                    v-if="!question.multiCorrect" />
                  <Checkbox
                    v-model="selectedOptions"
                    :inputId="option._id"
                    name="dynamic"
                    :value="option._id"
                    v-else />
                  <label
                    :for="option._id"
                    class="ml-2 whitespace-pre-line break-words"
                    >{{ option.text }}</label
                  >
                </div>
              </template>

              <template #footer>
                <div class="flex justify-end gap-4">
                  <Button
                    label="Prev"
                    outlined
                    @click="handleStepChange(idx)"
                    v-if="idx > 0" />
                  <Button
                    label="Next"
                    @click="handleStepChange(idx + 2)"
                    v-if="idx < attempt.questionOrder.length - 1" />
                  <Button
                    label="Submit"
                    @click="submitExam"
                    v-if="allQuestionsAnswered"
                    severity="danger"
                    :loading="isSubmitting" />
                </div>
              </template>
            </Card>
          </StepPanel>
        </StepPanels>
      </Stepper>
    </template>
  </Card>
</template>

<style lang="css" scoped>
.no-mt {
  margin-top: unset !important;
}
</style>
