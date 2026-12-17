import {deleteEntity, updateEntity} from '@/lib/catalog/entity-api';

type Params = {params: Promise<{entity: string; id: string}>};

export async function PATCH(request: Request, {params}: Params) {
  const {entity, id} = await params;
  return updateEntity(request, entity, id);
}

export async function DELETE(request: Request, {params}: Params) {
  const {entity, id} = await params;
  return deleteEntity(request, entity, id);
}
