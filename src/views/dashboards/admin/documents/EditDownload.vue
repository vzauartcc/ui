<script setup lang="ts">
import SingleFileUpload from '@/components/admin/SingleFileUpload.vue';
import { filesService } from '@/services/files/files.service';
import type { IDownload } from '@/services/files/files.types';
import { s3Service } from '@/services/s3.service';
import { useTitle } from '@/utils/title';
import { useUserStore } from '@/stores/user';
import { toastError, toastSuccess } from '@/utils/toast';
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import { Form, FormField } from '@primevue/forms';
import type { FormResolverOptions, FormSubmitEvent } from '@primevue/forms';
import Button from 'primevue/button';
import Card from 'primevue/card';
import FloatLabel from 'primevue/floatlabel';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import ProgressBar from 'primevue/progressbar';
import ProgressSpinner from 'primevue/progressspinner';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const id = Array.isArray(route.params.id)
  ? route.params.id[0]
  : route.params.id;

const router = useRouter();
const userStore = useUserStore();
const { isSubmitting, execute } = useAsyncSubmit();
const fileData = ref<File | null>(null);

const RESTRICTED_CATEGORIES = new Set(['ins', 'insguides']);

const typeOptions = computed(() => {
  const options = [
    {
      name: 'Facility Files',
      value: 'sectorFiles',
    },
    {
      name: 'Instructor Guides',
      value: 'insguides',
    },
    {
      name: 'Instructor Reference',
      value: 'ins',
    },
    {
      name: 'Training Downloads',
      value: 'training',
    },
  ];

  return options.filter(
    (o) => userStore.isTrainingStaff || !RESTRICTED_CATEGORIES.has(o.value),
  );
});

const file = ref<IDownload | null>(null);
const initialValues = ref<Partial<IDownload>>({});

onMounted(async () => {
  if (!id) {
    return;
  }

  if (id === 'new') {
    useTitle('Create Download');

    initialValues.value = {
      _id: '',
      name: '',
      description: '',
      fileName: '',
      category: '',
    };
    file.value = {} as IDownload;

    return;
  }
  try {
    useTitle('Edit Download');

    const data = await filesService.getDownload(id);

    file.value = data;
    initialValues.value = data;
  } catch (error) {
    console.error('error getting download', error);
  }
});

const resolver = ({ values }: FormResolverOptions) => {
  const errors: Record<string, Array<{ message: string }>> = {};

  if (!values.name) {
    errors.name = [{ message: 'Name is required' }];
  }

  if (!values.category) {
    errors.category = [{ message: 'Category is required' }];
  }

  if (values.description && values.description.length > 5000) {
    errors.description = [
      { message: 'Description must be less than 5000 characters.' },
    ];
  }

  return {
    values,
    errors,
  };
};

const onSubmit = async (event: FormSubmitEvent) => {
  if (!event.valid) {
    return;
  }

  const { values } = event;

  await execute(async () => {
    const currentFile = file.value;

    if (currentFile?._id) {
      const data = await filesService.editDownload(
        currentFile._id,
        values as IDownload,
        fileData.value,
      );

      if (data.url !== '') {
        await uploadDownload(data.url);
      }

      toastSuccess(
        'Download Saved!',
        'Successfully saved changes to the download.',
      );
    } else {
      const data = await filesService.createDownload(
        values as IDownload,
        fileData.value,
      );

      if (data.url !== '') {
        await uploadDownload(data.url);
      }
      toastSuccess('Download Created!', 'Successfully created the download.');
    }
    router.push('/admin/files/downloads');
  });

  uploadProgress.value = -1;
};

const uploadProgress = ref(-1);
const uploadDownload = async (url: string) => {
  const upload = fileData.value;

  if (!upload) {
    return;
  }

  try {
    uploadProgress.value = 0;
    await s3Service.upload(
      url,
      upload,
      upload.type,
      (progress) => (uploadProgress.value = progress),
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
</script>

<template>
  <ProgressSpinner v-if="!file" />
  <Card v-else>
    <template #title
      >{{ initialValues._id ? 'Edit' : 'Create' }} Download</template
    >
    <template #content>
      <Form
        v-slot="$form"
        :resolver
        v-model:initialValues="initialValues"
        @submit="onSubmit">
        <div class="grid grid-cols-1 gap-5">
          <FormField v-slot="$field" name="name">
            <FloatLabel variant="on">
              <InputText id="name" class="w-1/2" />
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

          <FormField v-slot="$field" name="description">
            <FloatLabel variant="on">
              <Textarea id="description" class="w-full" :rows="3" />
              <label for="description">Description</label>
            </FloatLabel>
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>

          <FormField v-slot="$field" name="category">
            <FloatLabel variant="on">
              <Select
                id="category"
                :options="typeOptions"
                optionLabel="name"
                optionValue="value"
                class="w-1/3" />
              <label for="category" class="required-field">Category</label>
            </FloatLabel>
            <Message
              v-if="$field?.invalid"
              severity="error"
              size="small"
              variant="simple"
              >{{ $field.error?.message }}</Message
            >
          </FormField>

          <SingleFileUpload
            v-model="fileData"
            :fileName="file.fileName"
            :maxFileSize="500 * 1024 * 1024" />

          <template v-if="uploadProgress >= 0">
            <span>Uploading</span>
            <ProgressBar :value="uploadProgress" />
          </template>

          <div class="flex justify-end">
            <Button
              type="submit"
              :label="file._id ? 'Save!' : 'Create!'"
              :disabled="
                !$form?.valid ||
                (!file._id && ($form?.name?.pristine || !fileData))
              "
              :loading="isSubmitting" />
          </div>
        </div>
      </Form>
    </template>
  </Card>
</template>

<style lang="css" scoped></style>
