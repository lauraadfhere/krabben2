import {createEntity, listEntity} from '@/lib/catalog/entity-api';

type Params = {params: Promise<{entity: string}>};

export async function GET(request: Request, {params}: Params) {
  return listEntity(request, (await params).entity);
}

export async function POST(request: Request, {params}: Params) {
  return createEntity(request, (await params).entity);
}
