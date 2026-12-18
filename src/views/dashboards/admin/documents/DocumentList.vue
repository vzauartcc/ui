<script setup lang="ts">
import AdminDocumentList from '@/components/documents/AdminDocumentList.vue';
import { filesService } from '@/services/files/files.service';
import type { IDocument } from '@/services/files/files.types';
import { useTitle } from '@/utils/title';
import { toastSuccess } from '@/utils/toast';
import { useAsyncSubmit } from '@/composables/useAsyncSubmit';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import { onMounted, ref } from 'vue';

useTitle('Documents');
const documents = ref<Array<IDocument> | null>(null);

onMounted(async () => {
  await loadDocuments();
});

const loadDocuments = async () => {
  try {
    const data = await filesService.getDocuments();

    documents.value = data;
  } catch (error) {
    console.error('error getting documents', error);
  }
};

const deleteData = ref<IDocument | null>(null);
const deleteVisible = ref(false);
const loadDelete = (data: IDocument) => {
  deleteData.value = data;
  deleteVisible.value = true;
};

const closeDelete = () => {
  deleteVisible.value = false;
  deleteData.value = null;
};

const { isSubmitting, execute } = useAsyncSubmit();

const deleteDocument = async () => {
  if (!deleteData.value) {
    return;
  }
  const documentId = deleteData.value._id;
  const documentName = deleteData.value.name;

  await execute(async () => {
    await filesService.deleteDocument(documentId);

    toastSuccess(
      'Document deleted!',
      `Document ${documentName} has been deleted.`,
    );
    closeDelete();
    loadDocuments();
  });
};
</script>

<template>
  <AdminDocumentList
    :items="documents"
    :type="'document'"
    @loadDelete="loadDelete" />
  <Dialog
    modal
    dismissableMask
    v-model:visible="deleteVisible"
    class="w-1/2"
    @hide="closeDelete"
    header="Delete Document?">
    <p>
      This will permanently delete the <b>{{ deleteData?.name }}</b> document.
    </p>
    <template #footer>
      <Button
        severity="danger"
        label="Delete"
        @click="deleteDocument"
        :loading="isSubmitting" />
      <Button outlined label="Cancel" @click="closeDelete" />
    </template>
  </Dialog>
</template>

<style lang="css" scoped></style>
