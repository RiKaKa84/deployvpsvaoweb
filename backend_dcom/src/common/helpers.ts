import * as mongoose from 'mongoose';
import { ICommonReturn, IPageDetail } from './common.interface';

export function CommonReturn(params: ICommonReturn) {
  return {
    data: params.data,
    status: params.status,
    statusCode: params.statusCode,
    message: params?.message,
  };
}

export function CheckIsMongoId(id: string) {
  return mongoose.Types.ObjectId.isValid(id);
}

export function paginating(
  totalCount: any,
  page: number,
  limit: number,
): IPageDetail {
  const totalDocs =
    totalCount && totalCount.length ? totalCount[0].totalCount : 0;
  const totalPage = Math.ceil(totalDocs / limit);
  const nextPage = page + 1 <= totalPage ? page + 1 : null;
  const prevPage = page - 1 > 0 ? page - 1 : null;
  const hasNextPage = page < totalPage ? true : false;
  const hasPrevPage = page > 1 ? true : false;

  return {
    totalDocs,
    totalPage,
    nextPage,
    prevPage,
    page,
    hasNextPage,
    hasPrevPage,
  };
}

export function paginatingFind(
  totalDocs: number,
  page: number,
  limit: number,
): IPageDetail {
  const totalPage = Math.ceil(totalDocs / limit);
  const nextPage = page + 1 <= totalPage ? page + 1 : null;
  const prevPage = page - 1 > 0 ? page - 1 : null;
  const hasNextPage = page < totalPage ? true : false;
  const hasPrevPage = page > 1 ? true : false;

  return {
    totalDocs,
    totalPage,
    nextPage,
    prevPage,
    page,
    hasNextPage,
    hasPrevPage,
  };
}